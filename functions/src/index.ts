import { initializeApp } from "firebase-admin/app";

initializeApp();

export { dailyThemeScheduler } from "./scheduler";
export { generateAndSaveThemes } from "./openai";
// T26: export { onVoteWrite } from "./voteCounter";
