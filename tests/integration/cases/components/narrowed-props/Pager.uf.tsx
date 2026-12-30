import { ref } from "@uxfront/unframework";

import PageButton from "./PageButton.uf.tsx";
import PageLink from "./PageLink.uf.tsx";
import QuietLink from "./QuietLink.uf.tsx";

const pageHref = (href: string, page: string): string => href.replace("{page}", page);

// A component, then a `<component is>`, takes the `href` its branch's test narrowed: in the else
// branch of `=== undefined` and the then branch of `!== undefined`, alone and inside an element,
// first as written and then in each row of a list. The first four branches read it nowhere else
// than in a listener, in what fills a component's slot or a `<component is>`'s, and in a tag
// candidate's children.
export default function Pager({
  href,
  quiet,
  rows,
}: {
  href?: string;
  quiet: boolean;
  rows: string[];
}) {
  const copied = ref("");
  function copy(value: string) {
    copied.value = value;
  }
  return (
    <nav aria-label="Pages">
      <output>{copied.value}</output>
      {href !== undefined && <PageButton label="copy" onPick={() => copy(href)} />}
      {href !== undefined && (
        <PageButton label="first">
          <small>{pageHref(href, "1")}</small>
        </PageButton>
      )}
      {href !== undefined && (
        <component is={quiet ? QuietLink : PageLink} label="last" href="#last">
          <small>{pageHref(href, "9")}</small>
        </component>
      )}
      {href !== undefined && (
        <component is={quiet ? "em" : "strong"}>{pageHref(href, "tag")}</component>
      )}
      {href === undefined ? (
        <PageButton label="a" />
      ) : (
        <PageLink label="a" href={pageHref(href, "a")} />
      )}
      {href !== undefined ? (
        <PageLink label="b" href={pageHref(href, "b")} />
      ) : (
        <PageButton label="b" />
      )}
      {href === undefined ? (
        <PageButton label="c" />
      ) : (
        <span>
          <PageLink label="c" href={pageHref(href, "c")} />
        </span>
      )}
      {href !== undefined ? (
        <span>
          <PageLink label="d" href={pageHref(href, "d")} />
        </span>
      ) : (
        <PageButton label="d" />
      )}
      {href === undefined ? (
        <PageButton label="e" />
      ) : (
        <component is={quiet ? QuietLink : PageLink} label="e" href={pageHref(href, "e")} />
      )}
      {href !== undefined ? (
        <component is={quiet ? QuietLink : PageLink} label="f" href={pageHref(href, "f")} />
      ) : (
        <PageButton label="f" />
      )}
      {href === undefined ? (
        <PageButton label="g" />
      ) : (
        <span>
          <component is={quiet ? QuietLink : PageLink} label="g" href={pageHref(href, "g")} />
        </span>
      )}
      {href !== undefined ? (
        <span>
          <component is={quiet ? QuietLink : PageLink} label="h" href={pageHref(href, "h")} />
        </span>
      ) : (
        <PageButton label="h" />
      )}
      <ul>
        {rows.map((row) => (
          <li key={row}>
            {href === undefined ? (
              <PageButton label={`${row}a`} />
            ) : (
              <PageLink label={`${row}a`} href={pageHref(href, `${row}a`)} />
            )}
            {href !== undefined ? (
              <PageLink label={`${row}b`} href={pageHref(href, `${row}b`)} />
            ) : (
              <PageButton label={`${row}b`} />
            )}
            {href === undefined ? (
              <PageButton label={`${row}c`} />
            ) : (
              <span>
                <PageLink label={`${row}c`} href={pageHref(href, `${row}c`)} />
              </span>
            )}
            {href !== undefined ? (
              <span>
                <PageLink label={`${row}d`} href={pageHref(href, `${row}d`)} />
              </span>
            ) : (
              <PageButton label={`${row}d`} />
            )}
            {href === undefined ? (
              <PageButton label={`${row}e`} />
            ) : (
              <component
                is={quiet ? QuietLink : PageLink}
                label={`${row}e`}
                href={pageHref(href, `${row}e`)}
              />
            )}
            {href !== undefined ? (
              <component
                is={quiet ? QuietLink : PageLink}
                label={`${row}f`}
                href={pageHref(href, `${row}f`)}
              />
            ) : (
              <PageButton label={`${row}f`} />
            )}
            {href === undefined ? (
              <PageButton label={`${row}g`} />
            ) : (
              <span>
                <component
                  is={quiet ? QuietLink : PageLink}
                  label={`${row}g`}
                  href={pageHref(href, `${row}g`)}
                />
              </span>
            )}
            {href !== undefined ? (
              <span>
                <component
                  is={quiet ? QuietLink : PageLink}
                  label={`${row}h`}
                  href={pageHref(href, `${row}h`)}
                />
              </span>
            ) : (
              <PageButton label={`${row}h`} />
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
