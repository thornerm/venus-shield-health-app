/**
 * Reads every record matching a query by walking the cursor.
 *
 * A single entity read stops at one page (or 5,000 records), so a screen that
 * derives totals, risk posture or system coverage from the whole set has to page
 * through it rather than silently stop at the cap.
 */
export async function fetchAll(entity, query = {}, options = {}) {
  const limit = options.limit || 500;
  const items = [];
  let cursor;

  for (;;) {
    const page = await entity.filter(query, { ...options, limit, cursor });
    items.push(...(page?.items || []));
    if (!page?.has_more || !page?.next_cursor) break;
    cursor = page.next_cursor;
  }

  return items;
}