import { ModuleBlogPost } from "@/modules/blog/pages/post";
/** The static `blog` segment wins over `/[group]/[id]`, so posts never reach the product page. */
export default ModuleBlogPost;
export { generateMetadata } from "@/modules/blog/pages/post";
