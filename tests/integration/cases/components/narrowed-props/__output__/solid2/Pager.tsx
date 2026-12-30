import PageButton from "./PageButton";
import PageLink from "./PageLink";
import QuietLink from "./QuietLink";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import { type ComponentProps, Dynamic, type JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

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
      <Show when={props.href !== undefined}>
        <PageButton label="copy" onPick={() => copy(props.href)} />
      </Show>
      <Show when={props.href !== undefined}>
        <PageButton label="first">
          <small>{pageHref(props.href, "1")}</small>
        </PageButton>
      </Show>
      <Show when={props.href !== undefined}>
        <Dynamic component={props.quiet ? QuietLink : PageLink} label="last" href="#last">
          <small>{pageHref(props.href, "9")}</small>
        </Dynamic>
      </Show>
      <Show when={props.href !== undefined}>
        <Dynamic component={props.quiet ? "em" : "strong"}>{pageHref(props.href, "tag")}</Dynamic>
      </Show>
      <Show
        when={props.href === undefined}
        fallback={<PageLink label="a" href={pageHref(props.href, "a")} />}
      >
        <PageButton label="a" />
      </Show>
      <Show when={props.href !== undefined} fallback={<PageButton label="b" />}>
        <PageLink label="b" href={pageHref(props.href, "b")} />
      </Show>
      <Show
        when={props.href === undefined}
        fallback={
          <span>
            <PageLink label="c" href={pageHref(props.href, "c")} />
          </span>
        }
      >
        <PageButton label="c" />
      </Show>
      <Show when={props.href !== undefined} fallback={<PageButton label="d" />}>
        <span>
          <PageLink label="d" href={pageHref(props.href, "d")} />
        </span>
      </Show>
      <Show
        when={props.href === undefined}
        fallback={
          <Dynamic
            component={props.quiet ? QuietLink : PageLink}
            label="e"
            href={pageHref(props.href, "e")}
          />
        }
      >
        <PageButton label="e" />
      </Show>
      <Show when={props.href !== undefined} fallback={<PageButton label="f" />}>
        <Dynamic
          component={props.quiet ? QuietLink : PageLink}
          label="f"
          href={pageHref(props.href, "f")}
        />
      </Show>
      <Show
        when={props.href === undefined}
        fallback={
          <span>
            <Dynamic
              component={props.quiet ? QuietLink : PageLink}
              label="g"
              href={pageHref(props.href, "g")}
            />
          </span>
        }
      >
        <PageButton label="g" />
      </Show>
      <Show when={props.href !== undefined} fallback={<PageButton label="h" />}>
        <span>
          <Dynamic
            component={props.quiet ? QuietLink : PageLink}
            label="h"
            href={pageHref(props.href, "h")}
          />
        </span>
      </Show>
      <ul>
        <KeyedFor each={props.rows} by={(row) => row}>
          {(row) => (
            <li>
              <Show
                when={props.href === undefined}
                fallback={
                  <PageLink label={`${row.value}a`} href={pageHref(props.href, `${row.value}a`)} />
                }
              >
                <PageButton label={`${row.value}a`} />
              </Show>
              <Show
                when={props.href !== undefined}
                fallback={<PageButton label={`${row.value}b`} />}
              >
                <PageLink label={`${row.value}b`} href={pageHref(props.href, `${row.value}b`)} />
              </Show>
              <Show
                when={props.href === undefined}
                fallback={
                  <span>
                    <PageLink
                      label={`${row.value}c`}
                      href={pageHref(props.href, `${row.value}c`)}
                    />
                  </span>
                }
              >
                <PageButton label={`${row.value}c`} />
              </Show>
              <Show
                when={props.href !== undefined}
                fallback={<PageButton label={`${row.value}d`} />}
              >
                <span>
                  <PageLink label={`${row.value}d`} href={pageHref(props.href, `${row.value}d`)} />
                </span>
              </Show>
              <Show
                when={props.href === undefined}
                fallback={
                  <Dynamic
                    component={props.quiet ? QuietLink : PageLink}
                    label={`${row.value}e`}
                    href={pageHref(props.href, `${row.value}e`)}
                  />
                }
              >
                <PageButton label={`${row.value}e`} />
              </Show>
              <Show
                when={props.href !== undefined}
                fallback={<PageButton label={`${row.value}f`} />}
              >
                <Dynamic
                  component={props.quiet ? QuietLink : PageLink}
                  label={`${row.value}f`}
                  href={pageHref(props.href, `${row.value}f`)}
                />
              </Show>
              <Show
                when={props.href === undefined}
                fallback={
                  <span>
                    <Dynamic
                      component={props.quiet ? QuietLink : PageLink}
                      label={`${row.value}g`}
                      href={pageHref(props.href, `${row.value}g`)}
                    />
                  </span>
                }
              >
                <PageButton label={`${row.value}g`} />
              </Show>
              <Show
                when={props.href !== undefined}
                fallback={<PageButton label={`${row.value}h`} />}
              >
                <span>
                  <Dynamic
                    component={props.quiet ? QuietLink : PageLink}
                    label={`${row.value}h`}
                    href={pageHref(props.href, `${row.value}h`)}
                  />
                </span>
              </Show>
            </li>
          )}
        </KeyedFor>
      </ul>
    </nav>
  );
}
