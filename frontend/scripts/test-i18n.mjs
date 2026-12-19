import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dictionary = JSON.parse(readFileSync(join(root, "lib/translations.json"), "utf8"));
for (const [key, values] of Object.entries(dictionary)) {
  assert.ok(key.trim() === key && key.length > 0, `Invalid key: ${key}`);
  assert.ok(Array.isArray(values) && values.length === 2 && values.every(value => typeof value === "string" && value.trim() && !value.includes("\uFFFD")), `Incomplete translation: ${key}`);
}

// Exercise the actual translator without starting Next.js or changing browser storage.
const modulePath = join(root, "lib/i18n.tsx");
const source = readFileSync(modulePath, "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
const testModule = { exports: {} };
new Function("require", "module", "exports", compiled)(createRequire(modulePath), testModule, testModule.exports);
const { translate } = testModule.exports;
for (const [key, [ru, tg]] of Object.entries(dictionary)) {
  assert.equal(translate("en", key), key);
  assert.equal(translate("ru", key), ru);
  assert.equal(translate("tg", key), tg);
}
assert.equal(translate("ru", "  Sign in "), "  Войти ");
assert.equal(translate("tg", "Unknown content"), "Unknown content");

function checkFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) { checkFiles(path); continue; }
    if (!path.endsWith(".tsx")) continue;
    const ast = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function visit(node) {
      if (ts.isCallExpression(node) && node.expression.getText(ast) === "t" && node.arguments.length === 1 && ts.isStringLiteral(node.arguments[0])) {
        assert.ok(Object.hasOwn(dictionary, node.arguments[0].text.trim()), `Missing UI translation in ${path}: ${node.arguments[0].text}`);
      }
      if (ts.isJsxElement(node) && node.openingElement.tagName.getText(ast) === "option" && node.children.some(child => child.getText(ast).includes("t("))) {
        assert.ok(node.openingElement.attributes.properties.some(prop => ts.isJsxAttribute(prop) && prop.name.getText(ast) === "value"), `Translated option changes submitted value in ${path}`);
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
  }
}
checkFiles(join(root, "app"));
checkFiles(join(root, "components"));
console.log(`PASS: ${Object.keys(dictionary).length} translation keys, English/fallback, Russian/Tajik dictionaries, UI keys and stable option values`);
