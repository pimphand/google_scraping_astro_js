import { expect, it } from "vitest";
import { detailFields } from "./maps-details.js";

it("reads business contacts, localized ratings, hours and verified social domains from a place panel", () => {
  const links = ["mailto:office@example.test","https://instagram.com/sekolah","https://facebook.com.example.test/impostor","https://wa.me/628123"].map(s => new URL(s));
  const panel = {
    querySelector: (selector:string) => ({
      getAttribute: () => selector.includes("star") ? "4,7 bintang" : selector.includes("ulasan") ? "1.234 ulasan" : null,
      textContent: selector.includes("category") ? "Sekolah" : null,
    }),
    querySelectorAll: (selector:string) => selector === "tr" ? [{querySelectorAll:() => [{textContent:"Senin"},{getAttribute:() => null,textContent:"08.00–16.00"}]}] : links,
  };
  expect(detailFields(panel as unknown as Element)).toMatchObject({category:"Sekolah", rating:4.7,reviews:1234,
    email:"office@example.test",instagram:"https://instagram.com/sekolah",facebook:null,whatsapp:"https://wa.me/628123",
    openingHours:{Senin:"08.00–16.00"},coverImage:null});
});
