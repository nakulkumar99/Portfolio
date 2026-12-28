import { useEffect, useState } from "react";
import { ArrowDown } from "lucide-react";
import FolderCards from "./FolderCards";
import GlassFolder, {
  type ArtPreset,
  type FolderFile,
  type FolderMenuItem,
} from "./ui/glass-folder-cards";

type Project = {
  title: string;
  description: string;
  image: string;
  tags: string[];
  github: string;
  demo: string;
  art: ArtPreset;
  sheetArt: ArtPreset;
  seed: number;
  tone: "light" | "dark";
  placement: "bottom-left" | "top-left" | "top-right";
};

const projects: Project[] = [
  {
    title: "Real-Time Chat Application",
    description:
      "Engineered a real-time messaging web app with secure sign-in using Supabase Auth.",
    image:
      "https://plus.unsplash.com/premium_photo-1684761949804-fd8eb9a5b6cc?q=80&w=1074&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    tags: ["React.js", "gsap", "Supabase Auth"],
    github: "https://github.com/nakulkumar99/Group-chatapp",
    demo: "https://nakul-chat.vercel.app/",
    art: "aurora",
    sheetArt: "glacier",
    seed: 3,
    tone: "light",
    placement: "bottom-left",
  },
  {
    title: "Weather Forecast Application",
    description:
      "Next.js real-time weather app delivering accurate forecasts, live temperature updates, interactive maps, and detailed city-wise meteorological insights worldwide.",
    image:
      "https://cdn.dribbble.com/userupload/5015400/file/original-c61751cdfbfdaf884a0cc8493917fc1d.png?resize=1600x1200",
    tags: ["Next.js", "DaisyUI", "Axios", "Recharts"],
    github: "https://github.com/nakulkumar99/Weather-application",
    demo: "https://weatherclimateapp.vercel.app/",
    art: "dusk",
    sheetArt: "ember",
    seed: 7,
    tone: "light",
    placement: "top-left",
  },
  {
    title: "Website Blocker",
    description:
      "Hello this is an Website Blocker browser extension is a tool that helps users limit or block access to specific websites while browsing.",
    image:
      "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?auto=format&fit=crop&q=80&w=800",
    tags: ["react", "CSS", "Tailwind", "Vite"],
    github: "https://github.com/nakulkumar99/Block-Box-Extension",
    demo: "https://github.com/nakulkumar99/Website-Blocker-Extension",
    art: "ember",
    sheetArt: "aurora",
    seed: 11,
    tone: "dark",
    placement: "top-right",
  },

  {
    title: "URL shortener, and profile dashboard.",
    description:
      "Modern full-stack web app with OAuth authentication, URL shortening, and dynamic profile dashboard.",
    image:
      "https://raw.githubusercontent.com/nakulkumar99/Express_FullStack_App/refs/heads/main/screenshots/shortner.png",
    tags: [
      "Express.js",
      "MySQL",
      "Drizzle ORM",
      "Arctic",
      "(OAuth)",
      "Argon2",
      "JWT",
    ],
    github: "https://github.com/nakulkumar99/Express_FullStack_App",
    demo: "https://express-fullstack-app.onrender.com/login",
    art: "aurora",
    sheetArt: "glacier",
    seed: 3,
    tone: "light",
    placement: "bottom-left",
  },
  {
    title: "Restaurant_App",
    description:
      "This is a simple and user-friendly app that lets customers view a restaurant's menu digitally. It shows different food categories like breakfast, lunch, evening, dinner and details.",
    image:
      "https://imgs.search.brave.com/58sYoKOr8W3cMwK5PL_W34UsBhh3mDNk8owjfDzrbro/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9jZG4u/ZHJpYmJibGUuY29t/L3VzZXJ1cGxvYWQv/MTQwMzI2NzgvZmls/ZS9vcmlnaW5hbC1l/ZWJkYjk5NjVkYjQy/MTRhZmRhMTUzYTBh/OTI2MmZmYy5wbmc_/Zm9ybWF0PXdlYnAm/cmVzaXplPTQwMHgz/MDAmdmVydGljYWw9/Y2VudGVy",
    tags: ["react", "CSS", "Tailwind", "Vite"],
    github: "https://github.com/nakulkumar99/Restaurant_Menu_Appllication..",
    demo: "https://nakulmenuapp.netlify.app/",
    art: "verdant",
    sheetArt: "dusk",
    seed: 5,
    tone: "light",
    placement: "bottom-left",
  },
];

const projectFiles = (project: Project): FolderFile[] => [
  {
    name: "Live Demo",
    meta: "Open site ↗",
    href: project.demo,
    art: project.sheetArt,
  },
  { name: "Source Code", meta: "GitHub ↗", href: project.github },
  { name: project.tags.join(" · "), meta: "Stack" },
];

const PROJECTS_INTRO = (
  <>
    <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-purple-300/70">
      Selected Work
    </p>
    <h2
      id="projects-heading"
      className="mx-auto mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl"
    >
      Projects, built with{" "}
      <span className="bg-gradient-to-r from-purple-300 via-fuchsia-300 to-purple-200 bg-clip-text text-transparent">
        purpose.
      </span>
    </h2>
    <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/55 lg:text-base">
      A collection of real-world builds shaped through clean interfaces,
      thoughtful motion, and dependable engineering.
    </p>
    <div className="mt-5 flex flex-col items-center gap-2.5 lg:mt-7">
      <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-white/45">
        Scroll to explore
      </span>
      <span
        aria-hidden="true"
        className="grid h-9 w-9 place-items-center rounded-full border border-purple-300/25 bg-white/[0.06] text-purple-200 shadow-[0_0_28px_rgba(168,85,247,0.22)] backdrop-blur-md lg:h-10 lg:w-10"
      >
        <ArrowDown
          className="h-4 w-4 motion-safe:animate-bounce"
          strokeWidth={1.75}
        />
      </span>
    </div>
  </>
);

/** Open a URL in a new tab synchronously from a click handler (popup-blocker friendly). */
const openExternal = (url: string) => {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const projectMenu = (project: Project): FolderMenuItem[] => [
  { label: "Open live demo", onSelect: () => openExternal(project.demo) },
  { label: "View source code", onSelect: () => openExternal(project.github) },
];

type FolderLayout = {
  width: number;
  /** Width of the empty "overall" folder that opens before the grid. */
  overallWidth: number;
  columns: number;
};

/** Approximate rendered height / width of a GlassFolder (326 / 340). */
const FOLDER_HEIGHT_RATIO = 0.96;

/** Overall (empty opener) folder width relative to a project folder. */
const OVERALL_FOLDER_SCALE = 1.35;

/**
 * Size the 4-folder board so the whole project grid stays inside the sticky
 * 100svh stage (including the footer hint and the scroll cue).
 */
function computeFolderLayout(): FolderLayout {
  if (typeof window === "undefined") {
    return { width: 340, overallWidth: 459, columns: 3 };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const columns = vw >= 1280 ? 3 : vh < 520 && vw >= 560 ? 4 : 2;
  const rows = Math.ceil(4 / columns);
  const compact = vw < 768;
  const gapX = compact ? 16 : 56;
  const gapY = compact ? 24 : 40;
  const footerH = compact ? 42 : 70;
  const safeY = compact ? 60 : 80;

  const availW = Math.min(1180, vw - 48);
  const widthByW = (availW - (columns - 1) * gapX) / columns;
  const availSceneH = vh - safeY * 2;
  const rowH = (availSceneH - footerH - (rows - 1) * gapY) / rows;
  const widthByH = rowH / FOLDER_HEIGHT_RATIO;
  const width = Math.max(96, Math.floor(Math.min(340, widthByW, widthByH)));
  const overallWidth = Math.min(
    availW,
    Math.round(width * OVERALL_FOLDER_SCALE),
  );

  return { width, overallWidth, columns };
}

function useFolderLayout() {
  const [layout, setLayout] = useState<FolderLayout>(computeFolderLayout);

  useEffect(() => {
    const update = () => {
      const next = computeFolderLayout();
      setLayout((prev) =>
        prev.width === next.width &&
        prev.overallWidth === next.overallWidth &&
        prev.columns === next.columns
          ? prev
          : next,
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return layout;
}

const Projects = () => {
  const { width: folderWidth, overallWidth, columns } = useFolderLayout();

  return (
    <div id="projects">
      <FolderCards
        shellWidth={overallWidth}
        shellLabel="Projects"
        shellMeta={`${projects.length} folders`}
        footer="Hover to lean · Click to open · ··· for more"
        intro={PROJECTS_INTRO}
      >
        <div
          data-fc-grid=""
          className="relative grid w-full items-end justify-items-center gap-x-4 gap-y-6 md:gap-x-14 md:gap-y-10"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {projects.map((project) => (
            <div
              key={project.title}
              data-fc-item=""
              className="will-change-transform"
              style={{ width: folderWidth }}
            >
              <GlassFolder
                label={project.title}
                art={project.art}
                seed={project.seed}
                width={folderWidth}
                tone={project.tone}
                action="more"
                labelPlacement={project.placement}
                appear={false}
                files={projectFiles(project)}
                menu={projectMenu(project)}
              />
            </div>
          ))}
        </div>
      </FolderCards>
      <ul className="sr-only">
        {projects.map((project) => (
          <li key={project.title}>
            {project.title}: {project.description}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Projects;
