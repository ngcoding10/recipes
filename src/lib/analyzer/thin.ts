/**
 * Ingredient pages that stay out of search engines and get no ads: ones we have not reviewed one by one, with no plain
 * explanation of their own. They are still reachable from the ingredient list. Review one (`checked`) or give it a line in
 * src/data/plain.ts and its page joins the sitemap by itself.
 */
import type { PageRow } from './pages';
export const isThin = ({ d, r }: PageRow) => !d.checked && !(r && r.is);
