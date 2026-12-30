import PageButton from "./PageButton";
import PageLink from "./PageLink";
import QuietLink from "./QuietLink";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import { type ComponentProps, Dynamic, type JSX } from "@solidjs/web";
import { Match, Show, Switch, omit } from "solid-js";

const pageHref = (href: string, page: string): string => href.replace("{page}", page);

export default function Pager(
  props: { href?: string; quiet: boolean; rows: string[] } & Omit<
    ComponentProps<"nav">,
    "href" | "quiet" | "rows" | "class" | "style"
  > & { class?: string; style?: JSX.CSSProperties },
) {
  const others = omit(props, "href", "quiet", "rows");

  const [copied, setCopied] = createState("");

  function copy(value: string) {
    setCopied(value);
  }

  return (
    <nav aria-label="Pages" {...others}>
      <output>{copied()}</output>
      <Show when={props.href !== undefined ? { href: props.href } : undefined}>
        {(narrowed) => <PageButton label="copy" onPick={() => copy(narrowed().href)} />}
      </Show>
      <Show when={props.href !== undefined ? { href: props.href } : undefined}>
        {(narrowed) => (
          <PageButton label="first">
            <small>{pageHref(narrowed().href, "1")}</small>
          </PageButton>
        )}
      </Show>
      <Show when={props.href !== undefined ? { href: props.href } : undefined}>
        {(narrowed) => (
          <Dynamic component={props.quiet ? QuietLink : PageLink} label="last" href="#last">
            <small>{pageHref(narrowed().href, "9")}</small>
          </Dynamic>
        )}
      </Show>
      <Show when={props.href !== undefined ? { href: props.href } : undefined}>
        {(narrowed) => (
          <Dynamic component={props.quiet ? "em" : "strong"}>
            {pageHref(narrowed().href, "tag")}
          </Dynamic>
        )}
      </Show>
      <Switch>
        <Match when={props.href === undefined}>
          <PageButton label="a" />
        </Match>
        <Match when={props.href === undefined ? undefined : { href: props.href }}>
          {(narrowed) => <PageLink label="a" href={pageHref(narrowed().href, "a")} />}
        </Match>
      </Switch>
      <Show
        when={props.href !== undefined ? { href: props.href } : undefined}
        fallback={<PageButton label="b" />}
      >
        {(narrowed) => <PageLink label="b" href={pageHref(narrowed().href, "b")} />}
      </Show>
      <Switch>
        <Match when={props.href === undefined}>
          <PageButton label="c" />
        </Match>
        <Match when={props.href === undefined ? undefined : { href: props.href }}>
          {(narrowed) => (
            <span>
              <PageLink label="c" href={pageHref(narrowed().href, "c")} />
            </span>
          )}
        </Match>
      </Switch>
      <Show
        when={props.href !== undefined ? { href: props.href } : undefined}
        fallback={<PageButton label="d" />}
      >
        {(narrowed) => (
          <span>
            <PageLink label="d" href={pageHref(narrowed().href, "d")} />
          </span>
        )}
      </Show>
      <Switch>
        <Match when={props.href === undefined}>
          <PageButton label="e" />
        </Match>
        <Match when={props.href === undefined ? undefined : { href: props.href }}>
          {(narrowed) => (
            <Dynamic
              component={props.quiet ? QuietLink : PageLink}
              label="e"
              href={pageHref(narrowed().href, "e")}
            />
          )}
        </Match>
      </Switch>
      <Show
        when={props.href !== undefined ? { href: props.href } : undefined}
        fallback={<PageButton label="f" />}
      >
        {(narrowed) => (
          <Dynamic
            component={props.quiet ? QuietLink : PageLink}
            label="f"
            href={pageHref(narrowed().href, "f")}
          />
        )}
      </Show>
      <Switch>
        <Match when={props.href === undefined}>
          <PageButton label="g" />
        </Match>
        <Match when={props.href === undefined ? undefined : { href: props.href }}>
          {(narrowed) => (
            <span>
              <Dynamic
                component={props.quiet ? QuietLink : PageLink}
                label="g"
                href={pageHref(narrowed().href, "g")}
              />
            </span>
          )}
        </Match>
      </Switch>
      <Show
        when={props.href !== undefined ? { href: props.href } : undefined}
        fallback={<PageButton label="h" />}
      >
        {(narrowed) => (
          <span>
            <Dynamic
              component={props.quiet ? QuietLink : PageLink}
              label="h"
              href={pageHref(narrowed().href, "h")}
            />
          </span>
        )}
      </Show>
      <ul>
        <KeyedFor each={props.rows} by={(row) => row}>
          {(row) => (
            <li>
              <Switch>
                <Match when={props.href === undefined}>
                  <PageButton label={`${row.value}a`} />
                </Match>
                <Match when={props.href === undefined ? undefined : { href: props.href }}>
                  {(narrowed) => (
                    <PageLink
                      label={`${row.value}a`}
                      href={pageHref(narrowed().href, `${row.value}a`)}
                    />
                  )}
                </Match>
              </Switch>
              <Show
                when={props.href !== undefined ? { href: props.href } : undefined}
                fallback={<PageButton label={`${row.value}b`} />}
              >
                {(narrowed) => (
                  <PageLink
                    label={`${row.value}b`}
                    href={pageHref(narrowed().href, `${row.value}b`)}
                  />
                )}
              </Show>
              <Switch>
                <Match when={props.href === undefined}>
                  <PageButton label={`${row.value}c`} />
                </Match>
                <Match when={props.href === undefined ? undefined : { href: props.href }}>
                  {(narrowed) => (
                    <span>
                      <PageLink
                        label={`${row.value}c`}
                        href={pageHref(narrowed().href, `${row.value}c`)}
                      />
                    </span>
                  )}
                </Match>
              </Switch>
              <Show
                when={props.href !== undefined ? { href: props.href } : undefined}
                fallback={<PageButton label={`${row.value}d`} />}
              >
                {(narrowed) => (
                  <span>
                    <PageLink
                      label={`${row.value}d`}
                      href={pageHref(narrowed().href, `${row.value}d`)}
                    />
                  </span>
                )}
              </Show>
              <Switch>
                <Match when={props.href === undefined}>
                  <PageButton label={`${row.value}e`} />
                </Match>
                <Match when={props.href === undefined ? undefined : { href: props.href }}>
                  {(narrowed) => (
                    <Dynamic
                      component={props.quiet ? QuietLink : PageLink}
                      label={`${row.value}e`}
                      href={pageHref(narrowed().href, `${row.value}e`)}
                    />
                  )}
                </Match>
              </Switch>
              <Show
                when={props.href !== undefined ? { href: props.href } : undefined}
                fallback={<PageButton label={`${row.value}f`} />}
              >
                {(narrowed) => (
                  <Dynamic
                    component={props.quiet ? QuietLink : PageLink}
                    label={`${row.value}f`}
                    href={pageHref(narrowed().href, `${row.value}f`)}
                  />
                )}
              </Show>
              <Switch>
                <Match when={props.href === undefined}>
                  <PageButton label={`${row.value}g`} />
                </Match>
                <Match when={props.href === undefined ? undefined : { href: props.href }}>
                  {(narrowed) => (
                    <span>
                      <Dynamic
                        component={props.quiet ? QuietLink : PageLink}
                        label={`${row.value}g`}
                        href={pageHref(narrowed().href, `${row.value}g`)}
                      />
                    </span>
                  )}
                </Match>
              </Switch>
              <Show
                when={props.href !== undefined ? { href: props.href } : undefined}
                fallback={<PageButton label={`${row.value}h`} />}
              >
                {(narrowed) => (
                  <span>
                    <Dynamic
                      component={props.quiet ? QuietLink : PageLink}
                      label={`${row.value}h`}
                      href={pageHref(narrowed().href, `${row.value}h`)}
                    />
                  </span>
                )}
              </Show>
            </li>
          )}
        </KeyedFor>
      </ul>
    </nav>
  );
}
