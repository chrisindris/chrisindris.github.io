"use strict";

// Keep a single contents list, including its scroll position, across both layouts.
const contents = document.getElementById("contents");
const rail = document.querySelector(".rail");
const drawer = document.getElementById("drawer");
const opener = document.getElementById("open-menu");
const compact = matchMedia("(max-width: 62rem)");
const links = [...contents.querySelectorAll("a")];
const destinations = links.map(link => document.getElementById(link.hash.slice(1)));
let current;

function revealLink() {
  if (!current || (compact.matches && !drawer.open)) return;
  const {top, bottom} = current.getBoundingClientRect();
  const box = contents.getBoundingClientRect();
  if (top < box.top || bottom > box.bottom) {
    contents.scrollTop += top - box.top - box.height / 3;
  }
}

function markSection() {
  // Use the last heading that passed the upper part of the reading area.
  const end = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;
  let index = destinations.findLastIndex(target => target.getBoundingClientRect().top <= (compact.matches ? 90 : 54));
  if (end) {
    const linked = links.findIndex(link => link.hash === location.hash);
    index = linked >= 0 && destinations[linked].getBoundingClientRect().top >= 0
      ? linked : links.length - 1;
  }
  const next = links[Math.max(index, 0)];
  if (current === next) return;
  current?.removeAttribute("aria-current");
  current = next;
  current.setAttribute("aria-current", "location");
  revealLink();
}
window.addEventListener("scroll", markSection, {passive: true});
window.addEventListener("resize", markSection);
window.addEventListener("pageshow", markSection);
window.addEventListener("hashchange", markSection);
document.fonts.ready.then(markSection);

function restoreContents() {
  rail.append(contents);
  opener.setAttribute("aria-expanded", "false");
}
opener.addEventListener("click", () => {
  drawer.append(contents);
  drawer.showModal();
  opener.setAttribute("aria-expanded", "true");
  revealLink();
});
document.getElementById("close-menu").onclick = () => drawer.close();
drawer.addEventListener("close", restoreContents);
drawer.addEventListener("click", event => {
  if (event.target === drawer && event.clientX >= drawer.getBoundingClientRect().right) drawer.close();
});
compact.addEventListener("change", () => {
  if (drawer.open) drawer.close();
  requestAnimationFrame(revealLink);
});
contents.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!drawer.open || !link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const target = document.getElementById(link.hash.slice(1));
  drawer.close();
  restoreContents();
  if (location.hash === link.hash) target.scrollIntoView();
  else location.hash = link.hash;
  target.tabIndex = -1;
  target.focus({preventScroll: true});
});
document.body.classList.add("enhanced");

// Each map topic links directly to the teaching evidence it describes.
const topics = {
  philosophy: [
    document.querySelector("#topic p").textContent,
    ["philosophy", "Read my philosophy"]
  ],
  design: [
    "Each incorrect answer to a well-designed question can reveal a different mistake in a student’s reasoning.",
    ["course-design", "Assessment questions"], ["conditionals", "CS1 conditionals lesson"]
  ],
  teaching: [
    "In the loops lesson, students solve a problem individually, compare solutions in pairs and teach the class how their code works.",
    ["loops", "Think-Pair-Teach"], ["cs1loops-feedback", "Student responses"]
  ],
  feedback: [
    "Students describe how a visible timer, clear expectations and conversations at their tables shaped the lesson.",
    ["cs1loops-feedback", "Feedback on CS1 Loops"], ["piazza", "Peer support on Piazza"]
  ],
  reflection: [
    "When should students work through a problem independently, and when can an AI tutor help?",
    ["ai-in-the-classroom", "AI in the classroom"], ["cs1-project", "CS1 project rubric"]
  ],
  research: [
    "The NUMI project explores how a mathematics tutor can guide students as they try again after a mistake.",
    ["numi", "NUMI research"], ["assignment-design", "Mastery in assignment design"]
  ],
  access: [
    "Private voting and time to think with a partner give students ways to participate without the pressure of speaking first.",
    ["accessibility", "Accessibility and positionality"], ["diversity", "Diversity statement"]
  ]
};
const graph = document.querySelector(".network");
const nodes = [...graph.querySelectorAll("[data-node]")];
const details = document.getElementById("topic");
const edges = [
  ...nodes.slice(1).map(node => ["philosophy", node.dataset.node]),
  ["design", "teaching"], ["teaching", "feedback"], ["feedback", "reflection"],
  ["reflection", "research"], ["research", "access"], ["access", "design"],
  ["design", "research"], ["teaching", "reflection"], ["teaching", "access"]
].map(pair => {
  const line = document.createElementNS(graph.namespaceURI, "line");
  pair.forEach((id, index) => {
    const point = graph.querySelector('[data-node="' + id + '"]').transform.baseVal[0].matrix;
    line.setAttribute("x" + (index + 1), point.e);
    line.setAttribute("y" + (index + 1), point.f);
  });
  graph.querySelector(".edges").append(line);
  return {line, pair};
});

function selectNode(node) {
  const id = node.dataset.node;
  const neighbors = new Set();
  for (const {line, pair} of edges) {
    line.classList.toggle("is-connected", pair.includes(id));
    if (pair.includes(id)) pair.forEach(key => neighbors.add(key));
  }
  for (const item of nodes) {
    const active = item === node;
    item.setAttribute("tabindex", active ? "0" : "-1");
    item.setAttribute("aria-pressed", String(active));
    item.classList.toggle("is-selected", active);
    item.classList.toggle("is-neighbor", !active && neighbors.has(item.dataset.node));
  }
  const [description, ...references] = topics[id];
  const heading = document.createElement("h2");
  heading.textContent = node.getAttribute("aria-label");
  const paragraph = document.createElement("p");
  paragraph.textContent = description;
  details.replaceChildren(heading, paragraph, ...references.map(([section, label]) => {
    const link = document.createElement("a");
    link.href = "#" + section;
    link.textContent = label;
    return link;
  }));
}

graph.addEventListener("click", event => {
  const node = event.target.closest("[data-node]");
  if (node) selectNode(node);
});
graph.addEventListener("keydown", event => {
  const index = nodes.indexOf(event.target);
  if (index < 0) return;
  const offsets = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Enter: 0, " ": 0};
  if (!(event.key in offsets)) return;
  event.preventDefault();
  const node = nodes[(index + offsets[event.key] + nodes.length) % nodes.length];
  node.focus();
  selectNode(node);
});
selectNode(nodes[0]);
markSection();

// Keep all explanations visible in the source and reveal the chart once it works.
const flowChart = document.querySelector(".flow-chart");
const stages = flowChart.querySelectorAll("button");
function selectStage(selected) {
  for (const stage of stages) {
    const active = stage === selected;
    stage.setAttribute("aria-pressed", String(active));
    document.getElementById(stage.getAttribute("aria-controls")).hidden = !active;
  }
}

const flowNotes = document.querySelector(".flow-notes");
for (const stage of stages) {
  stage.addEventListener("click", () => {
    selectStage(stage);
    if (flowNotes.getBoundingClientRect().bottom > innerHeight) {
      flowNotes.scrollIntoView({block: "nearest", behavior: "instant"});
    }
  });
}
selectStage(stages[0]);
flowChart.hidden = false;
