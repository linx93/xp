import { pathToFileURL } from "node:url";

export function isMainModule(moduleUrl: string, argvPath = process.argv[1]) {
  if (!argvPath) {
    return false;
  }

  return moduleUrl === pathToFileURL(argvPath).href;
}
