import type { Column } from "../model.ts";

export const initialBoard: Column[] = [
  {
    id: "backlog",
    name: "Backlog",
    cards: [
      { id: "research", title: "Research competitor sites", details: "Collect examples of navigation, pricing pages, and onboarding flows." },
      { id: "resources", title: "Plan the resource hub", details: "Outline the categories and content needed for launch." },
      { id: "mobile", title: "Audit mobile experience", details: "Review key pages on small screens and document usability issues." },
    ],
  },
  {
    id: "todo",
    name: "To Do",
    cards: [
      { id: "homepage", title: "Write homepage copy", details: "Draft the headline, value proposition, and calls to action." },
      { id: "components", title: "Define component styles", details: "Set the visual rules for buttons, forms, and navigation." },
      { id: "assets", title: "Gather brand assets", details: "Organize logo files, typefaces, and product photography." },
    ],
  },
  {
    id: "progress",
    name: "In Progress",
    cards: [
      { id: "wireframes", title: "Design homepage wireframes", details: "Explore layouts for the hero, feature sections, and footer." },
      { id: "navigation", title: "Build the navigation", details: "Implement the desktop menu and its mobile counterpart." },
    ],
  },
  {
    id: "review",
    name: "In Review",
    cards: [
      { id: "sitemap", title: "Review sitemap", details: "Confirm page hierarchy and naming with the team." },
      { id: "palette", title: "Check color contrast", details: "Verify that the proposed palette meets accessibility targets." },
    ],
  },
  {
    id: "done",
    name: "Done",
    cards: [
      { id: "kickoff", title: "Kick off the redesign", details: "Align the team on the project goals and scope." },
      { id: "analytics", title: "Capture analytics baseline", details: "Record traffic and conversion metrics for the current site." },
    ],
  },
];
