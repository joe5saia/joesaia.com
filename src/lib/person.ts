export const person = {
  "@type": "Person",
  "@id": new URL("/#person", import.meta.env.SITE).href,
  name: "Joe Saia",
  description:
    "Engineering leader and PhD economist who builds AI-native organizations.",
  url: new URL("/about/", import.meta.env.SITE).href,
  jobTitle: "Engineering leader",
  sameAs: [
    "https://github.com/joe5saia/",
    "https://www.linkedin.com/in/joe-saia/",
  ],
};
