import { Actor } from "apify";
import { runActor } from "./lib/runner.js";

await Actor.main(() => runActor("clean", Actor));
