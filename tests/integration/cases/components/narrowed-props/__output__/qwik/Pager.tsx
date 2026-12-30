import PageButton from "./PageButton";
import PageLink from "./PageLink";
import QuietLink from "./QuietLink";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

const pageHref = (href: string, page: string): string => href.replace("{page}", page);

export default component$<
  { href?: string; quiet: boolean; rows: string[] } & Omit<
    PropsOf<"nav">,
    "href" | "quiet" | "rows" | "class" | "style"
  > & { class?: ClassList; style?: CSSProperties }
>(({ href, quiet, rows, class: className, style, ...attributes }) => {
  const copied = useSignal("");

  const copy = $((value: string) => {
    copied.value = value;
  });

  const Tag = quiet ? QuietLink : PageLink;
  const Tag_1 = quiet ? "em" : "strong";
  const Tag_2 = quiet ? QuietLink : PageLink;
  const Tag_3 = quiet ? QuietLink : PageLink;
  const Tag_4 = quiet ? QuietLink : PageLink;
  const Tag_5 = quiet ? QuietLink : PageLink;
  const Tag_6 = quiet ? QuietLink : PageLink;
  const Tag_7 = quiet ? QuietLink : PageLink;
  const Tag_8 = quiet ? QuietLink : PageLink;
  const Tag_9 = quiet ? QuietLink : PageLink;

  return (
    <nav aria-label="Pages" class={className} style={style} {...attributes}>
      <output>{copied.value}</output>
      <>{href !== undefined ? <PageButton label="copy" onPick$={() => copy(href)} /> : null}</>
      <>
        {href !== undefined ? (
          <PageButton label="first">
            <small>{pageHref(href, "1")}</small>
          </PageButton>
        ) : null}
      </>
      <>
        {href !== undefined ? (
          <Tag label="last" href="#last">
            <small>{pageHref(href, "9")}</small>
          </Tag>
        ) : null}
      </>
      <>{href !== undefined ? <Tag_1>{pageHref(href, "tag")}</Tag_1> : null}</>
      <>
        {href === undefined ? (
          <PageButton label="a" />
        ) : (
          <PageLink label="a" href={pageHref(href, "a")} />
        )}
      </>
      <>
        {href !== undefined ? (
          <PageLink label="b" href={pageHref(href, "b")} />
        ) : (
          <PageButton label="b" />
        )}
      </>
      <>
        {href === undefined ? (
          <PageButton label="c" />
        ) : (
          <span>
            <PageLink label="c" href={pageHref(href, "c")} />
          </span>
        )}
      </>
      <>
        {href !== undefined ? (
          <span>
            <PageLink label="d" href={pageHref(href, "d")} />
          </span>
        ) : (
          <PageButton label="d" />
        )}
      </>
      <>
        {href === undefined ? (
          <PageButton label="e" />
        ) : (
          <Tag_2 label="e" href={pageHref(href, "e")} />
        )}
      </>
      <>
        {href !== undefined ? (
          <Tag_3 label="f" href={pageHref(href, "f")} />
        ) : (
          <PageButton label="f" />
        )}
      </>
      <>
        {href === undefined ? (
          <PageButton label="g" />
        ) : (
          <span>
            <Tag_4 label="g" href={pageHref(href, "g")} />
          </span>
        )}
      </>
      <>
        {href !== undefined ? (
          <span>
            <Tag_5 label="h" href={pageHref(href, "h")} />
          </span>
        ) : (
          <PageButton label="h" />
        )}
      </>
      <ul>
        {rows.map((row) => (
          <li key={row}>
            <>
              {href === undefined ? (
                <PageButton label={`${row}a`} />
              ) : (
                <PageLink label={`${row}a`} href={pageHref(href, `${row}a`)} />
              )}
            </>
            <>
              {href !== undefined ? (
                <PageLink label={`${row}b`} href={pageHref(href, `${row}b`)} />
              ) : (
                <PageButton label={`${row}b`} />
              )}
            </>
            <>
              {href === undefined ? (
                <PageButton label={`${row}c`} />
              ) : (
                <span>
                  <PageLink label={`${row}c`} href={pageHref(href, `${row}c`)} />
                </span>
              )}
            </>
            <>
              {href !== undefined ? (
                <span>
                  <PageLink label={`${row}d`} href={pageHref(href, `${row}d`)} />
                </span>
              ) : (
                <PageButton label={`${row}d`} />
              )}
            </>
            <>
              {href === undefined ? (
                <PageButton label={`${row}e`} />
              ) : (
                <Tag_6 label={`${row}e`} href={pageHref(href, `${row}e`)} />
              )}
            </>
            <>
              {href !== undefined ? (
                <Tag_7 label={`${row}f`} href={pageHref(href, `${row}f`)} />
              ) : (
                <PageButton label={`${row}f`} />
              )}
            </>
            <>
              {href === undefined ? (
                <PageButton label={`${row}g`} />
              ) : (
                <span>
                  <Tag_8 label={`${row}g`} href={pageHref(href, `${row}g`)} />
                </span>
              )}
            </>
            {href !== undefined ? (
              <span>
                <Tag_9 label={`${row}h`} href={pageHref(href, `${row}h`)} />
              </span>
            ) : (
              <PageButton label={`${row}h`} />
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
});
