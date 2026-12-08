export type Milestone = {
  id: string;
  year: number;
  contentYear: number;
  label: string;
  renderOnTimeline?: boolean;
};

export const milestones: Milestone[] = [
  {
    id: "university-founded",
    year: 1583,
    contentYear: 1583,
    label: "University Foundation",
  },
  // Pause for the map overlay without drawing a timeline milestone stem.
  {
    id: "map-1682",
    year: 1682,
    contentYear: 1682,
    label: "",
    renderOnTimeline: false,
  },
  {
    id: "school-of-medicine",
    year: 1726,
    contentYear: 1726,
    label: "School of Medicine",
  },
  {
    id: "james-barry",
    year: 1809,
    contentYear: 1809,
    label: "Margaret Bulkley / James Barry",
  },
  {
    id: "elizabeth-garrett",
    year: 1862,
    contentYear: 1862,
    label: "Elizabeth Garrett",
  },
  {
    id: "first-classes",
    year: 1867,
    contentYear: 1867,
    label: "First Classes for Women",
  },
  {
    id: "edinburgh-forty",
    year: 1869,
    contentYear: 1869,
    label: "Edinburgh Seven/Forty",
  },
  {
    id: "surgeons-hall-riot",
    year: 1870,
    contentYear: 1870,
    label: "The Riot",
  },
  {
    id: "physiology-students",
    year: 1875,
    contentYear: 1875,
    label: "Physiology Students",
  },
  {
    id: "school-for-women",
    year: 1886,
    contentYear: 1886,
    label: "School of Medicine for Women",
  },
  {
    id: "college-for-women",
    year: 1889,
    contentYear: 1889,
    label: "College of Medicine for Women",
  },
  {
    id: "school-and-college-students",
    year: 1911,
    contentYear: 1911,
    label: "School and College Students",
  },
  {
    id: "career-locations",
    year: 1911,
    contentYear: 1915,
    label: "Career Locations",
  },
  {
    id: "equal-medical-education",
    year: 1916,
    contentYear: 1916,
    label: "Equal Medical Education",
  },
  {
    id: "pause-1920",
    year: 1920,
    contentYear: 1920,
    label: "",
    renderOnTimeline: false,
  },
  {
    id: "international-female-medics",
    year: 1926,
    contentYear: 1926,
    label: "",
    renderOnTimeline: false,
  },
  {
    id: "pause-1966",
    year: 1966,
    contentYear: 1966,
    label: "",
    renderOnTimeline: false,
  },
];

export const historicalEvents = [
  {
    startYear: 1590,
    endYear: 1591,
    description: "MICROSCOPE",
  },
  {
    startYear: 1628,
    endYear: 1629,
    description: "BLOOD CIRCULATION\nDISCOVERED",
  },
  {
    startYear: 1670,
    endYear: 1671,
    description: "FIRST MICROORGANISMS\nOBSERVED",
  },
  {
    startYear: 1687,
    endYear: 1688,
    description: "NEWTON'S LAWS\nOF MOTION",
  },
  {
    startYear: 1740,
    endYear: 1800,
    description: "SCOTTISH ENLIGHTENMENT",
  },
  {
    startYear: 1825,
    endYear: 1826,
    description: "DARWIN STUDIES\nIN EDINBURGH",
  },
  {
    startYear: 1846,
    endYear: 1847,
    description: "LONDON-EDINBURGH\nRAILWAY OPENS",
  },
  {
    startYear: 1879,
    endYear: 1880,
    description: "ROYAL INFIRMARY\nOPENS (NOW EFI)",
  },

  // {
  //   startYear: 1884,
  //   endYear: 1885,
  //   description: "TRIPLE QUALIFICATIONS"
  // },
  // {
  //   startYear: 1892,
  //   endYear: 1893,
  //   description: "WOMEN ADMITTED TO UNIVERSITIES"
  // },
  // {
  //   startYear: 1832,
  //   endYear: 1903,
  //   description: "SUFFRAGE"
  // },
  // {
  //   startYear: 1886,
  //   endYear: 1911,
  //   description: "NON-UNIVERSITY\nMEDICAL EDUCATION",
  // },
  {
    startYear: 1914,
    endYear: 1918,
    description: "WW1",
  },
  {
    startYear: 1928,
    endYear: 1929,
    description: "EQUAL VOTING\nRIGHTS"
  },
  {
    startYear: 1939,
    endYear: 1945,
    description: "WW2",
  },
  {
    startYear: 1960,
    endYear: 1961,
    description: "FIRST KIDNEY\nTRANSPLANT",
  },
  {
    startYear: 1996,
    endYear: 1997,
    description: "DOLLY THE\nSHEEP CLONED",
  },
];

export type ImageMarkerConfig = {
  id: string;
  year: number;
  coordinates: [number, number];
  alt: string;
};

export const timelineImageMarkers: ImageMarkerConfig[] = [
  {
    id: "university-founded",
    year: 1583,
    coordinates: [55.94741706177913, -3.1872452967325717],
    alt: "University of Edinburgh",
  },
  {
    id: "school-of-medicine",
    year: 1726,
    coordinates: [55.94741706177913, -3.1872452967325717],
    alt: "School of Medicine",
  },
  {
    id: "school-of-medicine",
    year: 1726,
    coordinates: [55.94843874572865, -3.1832826837322448],
    alt: "Old Surgeon's Hall",
  },
  {
    id: "first-classes",
    year: 1867,
    coordinates: [55.953587, -3.205565],
    alt: "68-73 Queen Street",
  },
  {
    id: "edinburgh-forty-home",
    year: 1870,
    coordinates: [55.942668948406876, -3.1868325772638566],
    alt: "15 Buccleuch Place\nSophia Jex-Blake, Isabel Thorne, \nand Matilda Chaplin lived here\n from 1869 to 1872",
  },
  {
    id: "surgeons-hall",
    year: 1870,
    coordinates: [55.946645682120604, -3.185338751775801],
    alt: "Surgeon's Hall",
  },
  {
    id: "physiology",
    year: 1875,
    coordinates: [55.96018424065475, -3.1874283008879383],
    alt: "18 East London Street",
  },
  {
    id: "school",
    year: 1886,
    coordinates: [55.94884986998478, -3.1830358396746496],
    alt: "School of Medicine for Women",
  },
  {
    id: "college",
    year: 1889,
    coordinates: [55.94772479242563, -3.1889092603064184],
    alt: "College of Medicine for Women",
  },
];

// Add a credit object for each milestone year that needs map or image credits.
// Use the card's contentYear; several cards share the same timeline/stem year.
// Fill in image to display an Image section. Empty image references stay hidden.
export const creditsByYear = [
  {
    year: 1583,
    map: "Edenburgum Scotiae Metropolis Cologne: G. Braun & F. Hogenberg, ca. 1582",
    image: "",
  },
  {
    year: 1682,
    map: "John Adair's map of Midlothian, from around 1682",
    image: "",
  },
  {
    year: 1726,
    map: "The plan of the city and castle of Edinburgh anno 1742 / by Willm. Edgar, architect.",
    image: "",
  },
  {
    year: 1809,
    map: "",
    image:
      "Dr James Barry, c. 1820s. Unknown artist. Museum Africa, Johannesburg. Wikimedia Commons. Public domain.",
  },
  {
    year: 1862,
    map: "",
    image:
      "Elizabeth Garrett Anderson. Photograph by Walery, published by Sampson Low & Co. in February 1889",
  },
  {
    year: 1867,
    map: "Plan of Edinburgh & Leith with Suburbs, from Ordnance and Actual Surveys. Constructed for the Post Office Directory. By John Bartholomew, F.R.G.S. 1867 ",
    image:
      "Street elevation from north east showing Mary Erskine School, 1910. Historic Environment Scotland Archives, via Trove.scot, image 2657634.",
  },
  {
    year: 1869,
    map: "",
    image: "",
    // Plain text keeps the portrait credits inside the exhibition without external links.
    imageCredits: [
      "Agnes McLaren (1837–1913) — Photographer unknown. Wikimedia Commons.",
      "Alice Jane Shannon Stewart Ker (1853–1943) — Photographer unknown. Source not identified.",
      "Edith Pechey (1845–1908) — Thomas Fall. National Portrait Gallery, London, NPG x12742. Wikimedia Commons.",
      "Eliza Louisa Walker Dunbar (1845–1925) — William Thomas Pike, 1898. Bristol in 1898: Contemporary Biographies, Vol. 2, p. 268. Wikimedia Commons.",
      "Emily Rosaline Orme (1835–1915) — Dante Gabriel Rossetti, c. 1853. Wikimedia Commons.",
      "Flora Stevenson (1839–1905) — Alexander Ignatius Roche, c. 1904. National Galleries of Scotland, PG 643.",
      "Isabel Thorne (1834–1910) — Look and Learn Picture Library, image YW012228L.",
      "Sophia Jex-Blake (1840–1912) — Photographer unknown. Wikimedia Commons. Alternative image: Wellcome Collection.",
      "Louisa Stevenson (1835–1908) — Photographer unknown. The Woman at Home, 2 January 1895, p. 269. Wikimedia Commons.",
      "Margaret Orr — Roger Jeffreys; Ancestry.com.",
      "Martha Cadell — Roger Jeffreys; Ancestry.com.",
      "Martha Cash — Roger Jeffreys; Ancestry.com.",
      "Matilda Chaplin — Roger Jeffreys; Ancestry.com.",
      "Mary Adamson Anderson Marshall (1837–1910) — Photographer unknown. Hibbert Family Tree, John Hibbert.",
    ],
  },
  {
    year: 1870,
    map: "Plan of Edinburgh & Leith with Suburbs, from Ordnance and Actual Surveys. Constructed for the Post Office Directory. By John Bartholomew, F.R.G.S. 1875",
    image: "Surgeons' Hall, Edinburgh, c. 1870. The National Archives",
  },
  {
    year: 1875,
    map: "Plan of Edinburgh & Leith with Suburbs, from Ordnance and Actual Surveys. Constructed for the Post Office Directory. By John Bartholomew, F.R.G.S. 1875",
    image:
      "Gayfield House, Edinburgh, Hstoric Environment Scotland, Trove.scot, image 1098306",
  },
  {
    year: 1886,
    map: "Plan of Edinburgh and Leith with Suburbs, from Ordnance and Actual Surveys. Constructed for the Post Office Directory by John Bartholomew. 1888-9",
    image:
      "Kim Traynor, “Chisholm House, Surgeons’ Square,” 23 July 2011, Geograph Britain and Ireland, CC BY-SA 2.0.",
  },
  {
    year: 1889,
    map: "Plan of Edinburgh and Leith with Suburbs, from Ordnance and Actual Surveys. Constructed for the Post Office Directory by John Bartholomew. 1888-9",
    image:
      "General view of Minto House, Chambers Street incorporating Free Tron Church, 1880. Historic Environment Scotland / Canmore, via trove.scot",
  },
  {
    year: 1911,
    map: "",
    image:
      "Royal Infirmary Clinique, P/PL1/C/062, 1912/13 Winter session. Courtesy of the Lothina Health Services Archive, Edinburgh.",
  },
];
