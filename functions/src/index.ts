import { initializeApp } from "firebase-admin/app";

initializeApp();

export { dailyThemeScheduler } from "./scheduler";
export { generateAndSaveThemes } from "./openai";
export { onVoteWrite } from "./voteCounter";
