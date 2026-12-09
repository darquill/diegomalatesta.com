import type { NavigationItem, Social } from "./types";

export const siteShortTitle = "Diego Malatesta";

export const siteTitle = `${siteShortTitle} · Principal Full-Stack Engineer`;

export const getNavigation = (pathname: string): NavigationItem[] => [
  {
    url: "/",
    label: "Home",
    current: pathname === "/",
    inFooter: false,
  },
  {
    url: "/contact",
    label: "Contact Me",
    current: pathname.startsWith("/contact"),
    inFooter: true,
  },
  {
    url: "/blog",
    label: "Blog",
    current: pathname.startsWith("/blog"),
    inFooter: false,
  },
  {
    url: "/portfolio",
    label: "Portfolio",
    current: pathname.startsWith("/portfolio"),
    inFooter: false,
  },
];

export const socials: Social[] = [
  {
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/diegomalatesta/",
  },
  {
    label: "GitHub",
    url: "https://github.com/darquill",
  },
];
