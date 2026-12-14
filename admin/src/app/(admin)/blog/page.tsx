import { requireUser } from "@/lib/auth";
import { listPosts } from "@/lib/posts";
import { Feed } from "./Feed";

export const metadata = { title: "Blog" };

export default async function Page() {
  await requireUser("blog");
  const posts = await listPosts();
  return (
    <>
      <div className="entete">
        <div>
          <h1>Blog</h1>
          <p className="sous">Comme sur un réseau social : vous publiez, et ça apparaît sur la page Actualités du site vitrine.</p>
        </div>
      </div>
      <Feed posts={posts} />
    </>
  );
}
