import type { NavigationItem, Social } from "./types";

export const siteShortTitle = "Diego Malatesta";

export const siteTitle = `${siteShortTitle} · Principal Full-Stack Engineer`;

export const getNavigation = (pathname: string): NavigationItem[] =>
  [
    {
      url: "/",
      label: "Home",
      current: pathname === "/",
      inFooter: false,
      enabled: true,
    },
    {
      url: "/contact",
      label: "Contact Me",
      current: pathname.startsWith("/contact"),
      inFooter: true,
      enabled: true,
    },
    {
      url: "/blog",
      label: "Blog",
      current: pathname.startsWith("/blog"),
      inFooter: false,
      enabled: false,
    },
    {
      url: "/portfolio",
      label: "Portfolio",
      current: pathname.startsWith("/portfolio"),
      inFooter: false,
      enabled: false,
    },
  ].filter(({ enabled }) => enabled);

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

export const CV_STATIC_URI: string = "https://static.diegomalatesta.com/Diego_Malatesta_CV.pdf"
