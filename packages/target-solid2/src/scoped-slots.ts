// A scoped slot's props and the fill that reads them, as Solid passes a component its props
// (ADR-0184): the child passes getters, `props.item?.({ get item() { return item.value; } })`, and
// the fill reads them through one parameter, `(slotProps) => <b>{slotProps.item}</b>`. Each part of
// the fill then tracks only what it reads, so new props for one call update the fill's elements in
// place. A value read in the call, or a destructured parameter, would be read by the effect that
// renders the slot, which would run the whole fill again and replace its elements.
import { js, jsxBranch, parseExpression, parseStatementsSource } from "@unframework.dev/codegen";
import type { ImportSet, JsxContext } from "@unframework.dev/codegen";
import type {
	BindingId,
	BindingKind,
	Expression,
	SlotFill,
	SlotOutletNode,
	TypeDeclaration,
	UfComponent,
} from "@unframework.dev/ir";

import { propertyKey } from "./composition.ts";
import { slice } from "./narrowing.ts";

// The ESTree node types, named through codegen's builders: a target imports only ir and codegen.
type AstExpression = Parameters<typeof js.callExpression>[0];
type TypeNode = Parameters<typeof js.tsTypeAnnotation>[0];

/** The parameter a destructured fill takes, before the name scope makes it unique. */
const FILL_PARAMETER = "slotProps";

/** How the fills of one output file read their slots' props. */
export class ScopedFills {
	readonly #imports: ImportSet;
	readonly #component: UfComponent;
	/** What each name a destructured fill binds reads: `slotProps.item`. */
	readonly #reads = new Map<BindingId, string>();
	/** The parameters claimed so far, which fills beside each other share. */
	readonly #parameters: Array<string> = [];
	/** The parameters of the fills being printed, innermost last. */
	readonly #around: Array<string> = [];
	/** The names {@link expression} prints as parameters of its own, and those that were read. */
	#own: { names: ReadonlySet<BindingId>; read: Set<BindingId> } | undefined;

	constructor(imports: ImportSet, component: UfComponent) {
		this.#imports = imports;
		this.#component = component;
	}

	/** How code reads a name a fill's parameter binds, written `text` in the source. */
	read(id: BindingId, text: string): string {
		if (this.#own?.names.has(id)) {
			this.#own.read.add(id);
			return text;
		}
		return this.#reads.get(id) ?? text;
	}

	/**
	 * A scoped fill as a function of one parameter. A pattern's names are read through it, by the
	 * keys they are bound from, and a fill that reads none of them takes none.
	 */
	fill(fill: SlotFill, context: JsxContext): AstExpression {
		const { name, pattern } = fill.parameter!;
		if (name !== undefined) {
			return js.arrowFunction([js.bindingIdentifier(name)], jsxBranch(fill.children, context));
		}
		const parameter = this.#parameter();
		let used = false;
		for (const { key, start } of boundKeys(pattern!.code)) {
			const at = pattern!.span.start + start;
			const binding = this.#component.bindings.find(
				(each) => each.kind === "slotScope" && each.span.start === at,
			)!;
			this.#reads.set(binding.id, `${parameter}${key}`);
			used ||= context.referenced.has(binding.id);
		}
		this.#around.push(parameter);
		try {
			const body = jsxBranch(fill.children, context);
			return js.arrowFunction(used ? [js.bindingIdentifier(parameter)] : [], body);
		} finally {
			this.#around.pop();
		}
	}

	/**
	 * An expression's code, printed by `print`. TypeScript keeps what a test narrows of a parameter
	 * in the functions inside the expression, and not what it narrows of a property. So a name read
	 * both inside and outside such a function is a parameter again, of a function called at once:
	 * `((tip) => (tip ? tags.map((tag) => tag + tip.text) : null))(slotProps.tip)`.
	 */
	expression(expression: Expression, print: () => string): string {
		const names = this.#readAcross(expression);
		if (!names.size) {
			return print();
		}
		const outer = this.#own;
		const own = { names, read: new Set<BindingId>() };
		this.#own = own;
		let code: string;
		try {
			code = print();
		} finally {
			this.#own = outer;
		}
		// A callback around the expression may read the name for it (src/narrowing.ts).
		const read = [...own.read];
		if (!read.length) {
			return code;
		}
		const parameters = read.map((id) => this.#component.bindings.find((each) => each.id === id)!);
		return `((${parameters.map(({ name }) => name).join(", ")}) => (${code}))(${read
			.map((id) => this.#reads.get(id)!)
			.join(", ")})`;
	}

	/** The first parameter no fill around the one being printed has. */
	#parameter(): string {
		const free = this.#parameters.find((name) => !this.#around.includes(name));
		if (free) {
			return free;
		}
		const name = this.#imports.claim(FILL_PARAMETER);
		this.#parameters.push(name);
		return name;
	}

	/** The names of destructured fills an expression reads both in a function inside it and not. */
	#readAcross(expression: Expression): ReadonlySet<BindingId> {
		const reads = expression.refs.flatMap((reference) =>
			reference.kind === "Binding" && this.#reads.has(reference.binding) ? [reference] : [],
		);
		if (reads.length < 2) {
			return new Set();
		}
		const functions = functionsIn(parseExpression(expression.code));
		const inside = new Set<BindingId>();
		const outside = new Set<BindingId>();
		for (const { binding, span } of reads) {
			const at = span.start - expression.span.start;
			const nested = functions.some(({ start, end }) => start <= at && at < end);
			(nested ? inside : outside).add(binding);
		}
		return new Set([...inside].filter((id) => outside.has(id)));
	}
}

/**
 * The object a slot outlet passes, with a getter for each value that reads something, which a fill
 * reads where it renders it. What reads nothing (`"x"`, `[1, 2]`) stays a property, and so does a
 * spread, which copies its object as the slot is called. `types` are the module's, and `print`
 * prints one value.
 */
export function slotPropsCode(
	node: SlotOutletNode,
	component: UfComponent,
	types: ReadonlyArray<TypeDeclaration>,
	print: (value: Expression) => string,
): string {
	const props = node.props!;
	const literal = parseExpression(props.code);
	if (literal.type !== "ObjectExpression") {
		throw new Error("A slot's props are an object literal: invalid IR.");
	}
	const type = component.slots!.slots.find(({ name }) => name === node.slot)!.props!.code;
	let code = "";
	let last = 0;
	for (const property of literal.properties) {
		const value = property.type === "SpreadElement" ? property.argument : property.value;
		const written = slice(props, value);
		const part = property.type === "Property" && property.shorthand ? expanded(written) : written;
		if (!part.refs.length || part.code === "undefined") {
			continue;
		}
		const printed = print(part);
		let text: string;
		if (property.type === "SpreadElement") {
			text = `...${printed}`;
		} else {
			const { key } = property;
			const returned = isPlainRead(printed, part, component)
				? ""
				: `: ${memberType(type, keyName(key), types)}`;
			text = `get ${props.code.slice(key.start, key.end)}()${returned} {\nreturn ${printed};\n}`;
		}
		code += props.code.slice(last, property.start) + text;
		last = property.end;
	}
	return code + props.code.slice(last);
}

/** A shorthand property's name as a value of its own: `item` of `{ item }`. */
function expanded(name: Expression): Expression {
	const refs = name.refs.map((reference) => {
		if (reference.kind !== "Binding") {
			return reference;
		}
		const { shorthand: _, ...rest } = reference;
		return rest;
	});
	return { ...name, refs };
}

/** Kinds of a name that holds a constant, whose literal or enum type a getter would widen. */
const CONSTANTS: ReadonlySet<BindingKind> = new Set([
	"localConst",
	"moduleConst",
	"import",
	"usedConst",
]);

/**
 * Whether TypeScript types printed code alike in a getter's body and as a property's value: a
 * member path (`item.value.note`) or a call with no arguments (`mode()`), of no constant. It types
 * any other property from what the slot declares, `` `${number}px` `` or a tuple, which a getter's
 * body does not see.
 */
function isPlainRead(printed: string, value: Expression, component: UfComponent): boolean {
	const constant = value.refs.some(
		(reference) =>
			reference.kind === "Binding" &&
			CONSTANTS.has(component.bindings.find(({ id }) => id === reference.binding)!.kind),
	);
	return !constant && isRead(parseExpression(printed));
}

/** {@link isPlainRead} by syntax alone. */
function isRead(node: AstExpression): boolean {
	switch (node.type) {
		case "ChainExpression":
		case "ParenthesizedExpression":
		case "TSNonNullExpression":
			return isRead(node.expression);
		case "MemberExpression":
			return node.object.type === "Identifier" || isRead(node.object);
		case "CallExpression":
			return node.callee.type === "Identifier" && !node.arguments.length;
		default:
			return false;
	}
}

/**
 * The type a slot's props type declares for a key, as a getter returns it: the member's own where
 * the slot declares an object type, an indexed access where it names one (`RowProps["size"]`), and
 * that of the members that have the key where it may be a union, whose every member an indexed
 * access asks for it: `Extract<Shape, { width?: unknown }>["width"]`.
 */
function memberType(props: string, key: string, types: ReadonlyArray<TypeDeclaration>): string {
	const declared = aliased(`${TYPE_PREFIX}${props};`)!;
	if (declared.type === "TSTypeLiteral") {
		const member = declared.members.find(
			(each) => each.type === "TSPropertySignature" && !each.computed && keyName(each.key) === key,
		);
		if (member?.type === "TSPropertySignature" && member.typeAnnotation) {
			const { type, start, end } = member.typeAnnotation.typeAnnotation;
			const text = props.slice(start - TYPE_PREFIX.length, end - TYPE_PREFIX.length);
			if (!member.optional) {
				return text;
			}
			// In a union, a function's or a conditional type would take the `undefined` as its own.
			return UNION_WRAPPED.has(type) ? `(${text}) | undefined` : `${text} | undefined`;
		}
	}
	const name = JSON.stringify(key);
	if (mayBeUnion(declared, types, new Set())) {
		return `Extract<${props}, { ${propertyKey(key)}?: unknown }>[${name}]`;
	}
	return declared.type === "TSTypeReference" ? `${props}[${name}]` : `(${props})[${name}]`;
}

/** What {@link memberType} parses a type after, as an alias's. */
const TYPE_PREFIX = "type Props = ";

/** The types a union takes in parentheses. */
const UNION_WRAPPED: ReadonlySet<string> = new Set([
	"TSFunctionType",
	"TSConstructorType",
	"TSConditionalType",
]);

/** The type an alias's declaration names, or `undefined` for an interface's. */
function aliased(declaration: string): TypeNode | undefined {
	const [statement] = parseStatementsSource(declaration).statements;
	return statement?.type === "TSTypeAliasDeclaration" ? statement.typeAnnotation : undefined;
}

/** Whether a type may be a union: one the module does not declare may be. */
function mayBeUnion(
	node: TypeNode,
	types: ReadonlyArray<TypeDeclaration>,
	seen: ReadonlySet<string>,
): boolean {
	switch (node.type) {
		case "TSTypeLiteral":
			return false;
		case "TSParenthesizedType":
			return mayBeUnion(node.typeAnnotation, types, seen);
		case "TSIntersectionType":
			return node.types.some((each) => mayBeUnion(each, types, seen));
		case "TSTypeReference": {
			const name = node.typeName.type === "Identifier" ? node.typeName.name : undefined;
			const declaration = types.find((each) => each.name === name);
			if (!declaration || seen.has(declaration.name)) {
				return true;
			}
			const type = aliased(declaration.code);
			return type !== undefined && mayBeUnion(type, types, new Set([...seen, declaration.name]));
		}
		default:
			return true;
	}
}

/** The name of a key written as an identifier, a string or a number. */
function keyName(key: { type: string }): string {
	const { name, value } = key as { name?: string; value?: string | number };
	return name ?? String(value);
}

/** What each name of a fill's object pattern reads (`.item`, `["data-id"]`), and where it is. */
function boundKeys(pattern: string): Array<{ key: string; start: number }> {
	const [statement] = parseStatementsSource(`(${pattern}) => {};`).statements;
	const arrow = statement?.type === "ExpressionStatement" ? statement.expression : undefined;
	const parameter = arrow?.type === "ArrowFunctionExpression" ? arrow.params[0] : undefined;
	if (parameter?.type !== "ObjectPattern") {
		throw new Error("A fill's parameter is a name or an object pattern: invalid IR.");
	}
	return parameter.properties.map((property) => {
		if (property.type !== "Property") {
			throw new Error("A fill's pattern holds names alone: invalid IR.");
		}
		const name = keyName(property.key);
		const key = propertyKey(name);
		return {
			key: key === name ? `.${key}` : `[${key}]`,
			// Past the parenthesis the pattern is parsed in.
			start: property.value.start - 1,
		};
	});
}

/** The functions inside an expression, by their offsets. */
function functionsIn(root: AstExpression): Array<{ start: number; end: number }> {
	const found: Array<{ start: number; end: number }> = [];
	const visit = (node: unknown): void => {
		if (typeof node !== "object" || node === null) {
			return;
		}
		const { type, start, end } = node as { type?: unknown; start: number; end: number };
		if (type === "ArrowFunctionExpression" || type === "FunctionExpression") {
			found.push({ start, end });
			return;
		}
		Object.values(node).forEach(visit);
	};
	visit(root);
	return found;
}
