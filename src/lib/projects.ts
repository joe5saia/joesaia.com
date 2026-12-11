import { getImage } from "astro:assets";
import { getCollection } from "astro:content";

/** Listed projects, by `order`, with their screenshots sized for cards. */
export async function getProjects() {
  // A project is listed when its entry has an `order`.
  const listed = (await getCollection("projects"))
    .flatMap((project) =>
      project.data.order ? [{ ...project, order: project.data.order }] : [],
    )
    .sort((a, b) => a.order - b.order);
  return Promise.all(
    listed.map(async (project) => ({
      ...project,
      image:
        project.data.image &&
        (await getImage({ src: project.data.image, widths: [400, 800] })),
    })),
  );
}
