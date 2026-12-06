import {cpSync, existsSync, mkdirSync} from "node:fs";
import {join} from "node:path";

const target = process.argv[2];
if (![".agents", ".claude", ".cursor"].includes(target))
  throw new Error("Choose .agents, .claude or .cursor");
const names = ["cliprelay-setup", "cliprelay-video-api", "cliprelay-image-api"];
const dest = join(target, "skills");
for (const name of names)
  if (existsSync(join(dest,name))) throw new Error("Already installed: " + name);
mkdirSync(dest,{recursive:true});
for (const name of names)
  cpSync(new URL("./skills/" + name + "/", import.meta.url), join(dest,name),
    {recursive:true,force:false,errorOnExist:true});
console.log("Installed three ClipRelay skills in " + dest);
