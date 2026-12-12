/** `/blog?page=` */
export interface ModuleBlogProps {
  searchParams: Promise<{ page?: string | string[] }>;
}

/** `/blog/[slug]` */
export interface ModuleBlogPostProps {
  params: Promise<{ slug: string }>;
}
