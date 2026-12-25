import edition from "../data/paper/latest.json";

/** Changes with every build that goes live, and with every new paper. */
export const paperBuild = () => `${edition.date}/${process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? ""}`;
