import { MenuData, ThaaliItem } from "../../../../types/typings"

// Mock data for the edit-selections preview, taken from the Rajab-ul-Asab 1448 F&B sheet.
// Item dates are calendar dates; getDistDate() rolls them up to the Wed/Sat distribution.
const item = (id: string, date: string, name: string, maxSize?: string): ThaaliItem => ({
  id,
  date,
  name,
  nothaali: false,
  reasonNoThaali: null,
  sizeRestrictionEnabled: !!maxSize,
  maxSize,
})

export const MOCK_ITEMS: ThaaliItem[] = [
  item("i1", "12-16-2026", "Chicken Akhni Pulao (1.5x)", "Half"),
  item("i2", "12-17-2026", "Bhindi Masala"),
  item("i3", "12-18-2026", "Haleem"),
  item("i4", "12-19-2026", "Chawal"),
  item("i5", "12-19-2026", "Mutton Kaari (Zabihat)"),
  item("i6", "12-21-2026", "Black Eyed Beans"),
  item("i7", "12-22-2026", "Chicken Kofta Tarkari"),
  item("i8", "12-23-2026", "Dal Gosht (Zabihat)"),
  item("i9", "12-28-2026", "Chicken Barra"),
  item("i10", "12-29-2026", "Chicken Hakka Noodles"),
  item("i11", "12-30-2026", "Chicken Panang Curry"),
  item("i12", "12-31-2026", "Thai Chicken Fried Rice (1.5x)", "Half"),
  item("i13", "01-01-2027", "Coconut Soup (16 oz)"),
  item("i14", "01-02-2027", "Pizza (Vine Ripe)"),
  item("i15", "01-03-2027", "Kheema Methi Bhaji"),
]

export const MOCK_SELECTIONS: Record<string, string> = {
  i1: "Half",
  i2: "Full",
  i3: "Full",
  i4: "Full",
  i5: "Full",
  i6: "Half",
  i7: "Full",
  i8: "Full",
  i9: "Full",
  i10: "Half",
  i11: "Full",
  i12: "Half",
  i13: "No Thaali",
  i14: "Full",
  i15: "Full",
}

export const MOCK_FAMILY_MAX_SIZE = "Full"

export const MOCK_MENU: MenuData = {
  timestamp: { seconds: 0, nanoseconds: 0 },
  displayYear: 1448,
  status: "active",
  displayMonthName: "Rajab al-Asab",
  submissions: [],
  items: MOCK_ITEMS,
}

// Next month, so the preview shows more than one editable menu
export const MOCK_NEXT_MENU: MenuData = {
  ...MOCK_MENU,
  displayMonthName: "Shabaan al-Karim",
  items: [
    item("s1", "01-09-2027", "Chicken Biryani (1.5x)", "Half"),
    item("s2", "01-11-2027", "Toor Dal"),
    item("s3", "01-13-2027", "Chicken Korma"),
    item("s4", "01-16-2027", "Kheer"),
    item("s5", "01-20-2027", "Paneer Tikka Masala"),
    item("s6", "01-23-2027", "Mutton Pulao (Zabihat)"),
    item("s7", "02-03-2027", "Chana Masala"),
    item("s8", "02-06-2027", "Chicken Haleem"),
  ],
}

export const MOCK_NEXT_SELECTIONS: Record<string, string> = {
  s1: "Half",
  s2: "Full",
  s3: "Full",
  s4: "Half",
  s5: "Full",
  s6: "Full",
  s7: "No Thaali",
  s8: "Full",
}
