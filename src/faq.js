/**
 * FAQ page content and rendering for GET /faq (ST-1 to ST-3).
 *
 * All approved wording lives in FAQ_PAGE, the single source of page text.
 * The page is static: no request data is read and no database or external
 * service is called. The page has no styling and no mailto: link.
 */

/** Approved page text, in display order. */
export const FAQ_PAGE = Object.freeze({
  title: "Frequently asked questions",
  heading: "Frequently asked questions",
  items: Object.freeze([
    Object.freeze({
      q: "How do I contact support?",
      a: "Email support@example.com, Monday to Friday, 9 am to 6 pm IST.",
    }),
    Object.freeze({
      q: "How do I check if the app is up?",
      a: "Open the System status link at the bottom of the home page.",
    }),
    Object.freeze({
      q: "What is this app?",
      a: "A sample app used to demo AI-assisted feature delivery.",
    }),
  ]),
  back: Object.freeze({ text: "Back to home", href: "/" }),
});

/**
 * Builds the FAQ page as a standalone HTML document.
 *
 * @param {typeof FAQ_PAGE} [page] Content to render. Defaults to FAQ_PAGE.
 * @returns {string} The HTML document.
 */
export function renderFaqPage(page = FAQ_PAGE) {
  const items = page.items.map(({ q, a }) => `<dt>${q}</dt><dd>${a}</dd>`).join("");
  return (
    '<!doctype html><html lang="en"><head>' +
    '<meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    `<title>${page.title}</title>` +
    "</head><body>" +
    `<h1>${page.heading}</h1>` +
    `<dl>${items}</dl>` +
    `<p><a href="${page.back.href}">${page.back.text}</a></p>` +
    "</body></html>"
  );
}

/**
 * Request handler for GET /faq. Reads no request data.
 *
 * @param {import("node:http").ServerResponse} res
 */
export function handleFaq(res) {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(renderFaqPage());
}
