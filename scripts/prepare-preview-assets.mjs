import fs from "node:fs";
import path from "node:path";
if (!fs.existsSync("dist/index.html")) throw Error("Build the app first.");
const walk = (d) =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap((e) =>
      e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)],
    );
const selected = new Set();
for (const file of walk("dist")) {
  const relative = path.relative("dist", file).replaceAll("\\", "/");
  if (
    /\.(?:png|jpe?g|webp|svg|ico|mp4)$/i.test(relative) &&
    !relative.startsWith("icons/") &&
    !["LOGO.png", "paypal-button.png"].includes(relative)
  )
    continue;
  const destination = path.join("dist-preview", relative);
  selected.add(path.resolve(destination));
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(file, destination);
}
const generatedRoot=path.resolve('dist-preview');
for(const file of walk(generatedRoot)){
 const resolved=fs.realpathSync(file);
 if(!resolved.startsWith(generatedRoot+path.sep))throw Error('Unsafe generated asset path.');
 if(!selected.has(path.resolve(file)))fs.unlinkSync(file);
}
console.log(
  "Prepared lightweight preview assets; website/product media is served from verified preview R2 aliases.",
);
