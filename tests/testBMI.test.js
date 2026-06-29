const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class MockElement {
  constructor(id) {
    this.id = id;
    this.value = "";
    this.textContent = "";
    this.style = { display: "" };
    this.listeners = {};
    this.focused = false;
  }

  addEventListener(type, callback) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(callback);
  }

  dispatch(type, event = {}) {
    for (const callback of this.listeners[type] || []) {
      callback(event);
    }
  }

  click() {
    this.dispatch("click");
  }

  focus() {
    this.focused = true;
  }
}

const elementIds = [
  "height",
  "weight",
  "calculateBtn",
  "resetBtn",
  "error",
  "result",
  "bmiNumber",
  "bmiStatus",
  "message"
];

const elements = Object.fromEntries(
  elementIds.map((id) => [id, new MockElement(id)])
);

const document = {
  getElementById(id) {
    return elements[id] || null;
  }
};

function loadPageScript() {
  const htmlPath = path.join(__dirname, "..", "testBMI.html");
  const html = fs.readFileSync(htmlPath, "utf8");
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);

  assert.ok(scriptMatch, "testBMI.html should contain an inline script.");

  vm.runInNewContext(scriptMatch[1], { document, console });
}

function setInputValues(height, weight) {
  elements.height.value = height;
  elements.weight.value = weight;
}

function runTests() {
  loadPageScript();

  setInputValues("170", "65");
  elements.calculateBtn.click();
  assert.equal(elements.bmiNumber.textContent, "22.5");
  assert.equal(elements.result.style.display, "block");
  assert.equal(elements.error.textContent, "");
  assert.ok(elements.bmiStatus.textContent.length > 0);
  assert.ok(elements.message.textContent.length > 0);

  setInputValues("", "65");
  elements.calculateBtn.click();
  assert.equal(elements.result.style.display, "none");
  assert.ok(elements.error.textContent.length > 0);

  setInputValues("160", "50");
  elements.weight.dispatch("keydown", { key: "Enter" });
  assert.equal(elements.bmiNumber.textContent, "19.5");
  assert.equal(elements.result.style.display, "block");

  elements.resetBtn.click();
  assert.equal(elements.height.value, "");
  assert.equal(elements.weight.value, "");
  assert.equal(elements.error.textContent, "");
  assert.equal(elements.result.style.display, "none");
  assert.equal(elements.height.focused, true);

  console.log("All BMI tests passed.");
}

runTests();
