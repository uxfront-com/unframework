// A project whose reference target is Astro, which lacks the capability its one example declares
// (`@requires interactivity`): the reference's cell is skipped, so the follower has no capture to
// compare with, and fails.
export default { targets: ["astro", "react"] };
