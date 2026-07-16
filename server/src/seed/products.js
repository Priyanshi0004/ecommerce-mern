/**
 * 16 products across 4 categories. Some of this data is deliberately shaped to
 * make demos work without contriving anything at demo time:
 *
 *  - "Aurora" appears in Audio AND Wearables, "Nomad" in Audio AND Home Office,
 *    "Halo" in Wearables AND Home Office. So ?q=aurora returns a cross-category
 *    result set, which makes search visibly *search* rather than look like a filter.
 *  - Halo Sleep Ring has countInStock 0 -> exercises the out-of-stock UI.
 *  - Ridge 4K Webcam has countInStock 2 -> order 3 and get a real 409.
 *  - Prices span 1999-34999 so price sorts produce visibly different orderings.
 *  - 16 items at limit=12 is exactly 2 pages, so pagination is real from the
 *    first seed; filtering to a category gives 4 results = 1 page, which
 *    exercises the hide-pagination branch.
 */
export const products = [
  // Audio
  {
    name: 'Aurora H1 Over-Ear Headphones',
    description:
      'Closed-back over-ear headphones with hybrid active noise cancellation, 40mm drivers, and 38-hour battery life. Memory-foam earcups and a folding aluminium frame.',
    category: 'Audio',
    priceCents: 24999,
    image: '/images/aurora-h1-headphones.svg',
    countInStock: 14,
  },
  {
    name: 'Pulse Wireless Earbuds',
    description:
      'Compact true-wireless earbuds with adaptive EQ and a pocketable charging case. Six hours per charge, 24 hours total, IPX4 sweat resistance.',
    category: 'Audio',
    priceCents: 8999,
    image: '/images/pulse-earbuds.svg',
    countInStock: 32,
  },
  {
    name: 'Nomad Portable Speaker',
    description:
      'Rugged Bluetooth speaker with passive bass radiator and IP67 dust and water protection. Twelve hours of playback and a braided carry loop.',
    category: 'Audio',
    priceCents: 12999,
    image: '/images/nomad-speaker.svg',
    countInStock: 9,
  },
  {
    name: 'Studio Desk Microphone',
    description:
      'Cardioid USB-C condenser microphone with a built-in shock mount, zero-latency headphone monitoring, and a tactile mute key.',
    category: 'Audio',
    priceCents: 15999,
    image: '/images/studio-microphone.svg',
    countInStock: 11,
  },

  // Wearables
  {
    name: 'Vertex Smartwatch',
    description:
      'Always-on AMOLED smartwatch with dual-band GPS, heart-rate and SpO2 sensors, and a seven-day battery. Sapphire glass over a recycled aluminium case.',
    category: 'Wearables',
    priceCents: 29999,
    image: '/images/vertex-smartwatch.svg',
    countInStock: 7,
  },
  {
    name: 'Trail Fitness Band',
    description:
      'Lightweight tracker with continuous heart-rate monitoring, sleep staging, and 20 workout modes. Fourteen-day battery and a soft silicone strap.',
    category: 'Wearables',
    priceCents: 4999,
    image: '/images/trail-fitness-band.svg',
    countInStock: 25,
  },
  {
    name: 'Halo Sleep Ring',
    description:
      'Titanium smart ring that tracks sleep stages, resting heart rate, and skin temperature overnight. Charges in 30 minutes, lasts six days.',
    category: 'Wearables',
    priceCents: 27999,
    image: '/images/halo-sleep-ring.svg',
    countInStock: 0, // intentionally out of stock — exercises the out-of-stock UI
  },
  {
    name: 'Aurora Sport Earclips',
    description:
      'Open-ear clip-on earphones that leave your ears unblocked for road running. Secure titanium arc, IPX5 rated, ten-hour battery.',
    category: 'Wearables',
    priceCents: 10999,
    image: '/images/aurora-sport-earclips.svg',
    countInStock: 18,
  },

  // Peripherals
  {
    name: 'Meridian Mechanical Keyboard',
    description:
      'Hot-swappable 75% mechanical keyboard with a gasket mount, PBT double-shot keycaps, and per-key backlighting. Wired USB-C or 2.4GHz wireless.',
    category: 'Peripherals',
    priceCents: 17999,
    image: '/images/meridian-keyboard.svg',
    countInStock: 13,
  },
  {
    name: 'Glide Wireless Mouse',
    description:
      'Ultralight 58g wireless mouse with a 26K optical sensor, PTFE feet, and a 70-hour charge. Six programmable buttons.',
    category: 'Peripherals',
    priceCents: 6999,
    image: '/images/glide-mouse.svg',
    countInStock: 27,
  },
  {
    name: 'Ridge 4K Webcam',
    description:
      'Four-megapixel webcam with autofocus, HDR, and a dual-mic array with noise suppression. Includes a magnetic privacy shutter.',
    category: 'Peripherals',
    priceCents: 13999,
    image: '/images/ridge-webcam.svg',
    countInStock: 2, // intentionally low — order 3 to demo the checkout stock guard
  },
  {
    name: 'Stack USB-C Hub',
    description:
      'Eight-in-one USB-C hub with 100W pass-through charging, dual 4K HDMI, gigabit ethernet, and an SD card reader. Aluminium body.',
    category: 'Peripherals',
    priceCents: 5999,
    image: '/images/stack-usb-hub.svg',
    countInStock: 41,
  },

  // Home Office
  {
    name: 'Lumen Desk Lamp',
    description:
      'Asymmetric LED desk lamp with tunable colour temperature and an ambient light sensor. Glare-free diffuser and a weighted matte base.',
    category: 'Home Office',
    priceCents: 9999,
    image: '/images/lumen-desk-lamp.svg',
    countInStock: 16,
  },
  {
    name: 'Pivot Monitor Arm',
    description:
      'Gas-spring single monitor arm supporting up to 32-inch, 9kg displays. Full tilt, swivel, and rotation with integrated cable routing.',
    category: 'Home Office',
    priceCents: 11999,
    image: '/images/pivot-monitor-arm.svg',
    countInStock: 12,
  },
  {
    name: 'Nomad Laptop Stand',
    description:
      'Folding aluminium laptop stand with six height positions and an open back for airflow. Collapses flat to 1.5cm for travel.',
    category: 'Home Office',
    priceCents: 1999,
    image: '/images/nomad-laptop-stand.svg',
    countInStock: 38,
  },
  {
    name: 'Halo Ring Light',
    description:
      'Fourteen-inch bi-colour ring light with stepless dimming, a desk clamp, and a phone cradle. Powered over USB-C.',
    category: 'Home Office',
    priceCents: 34999,
    image: '/images/halo-ring-light.svg',
    countInStock: 6,
  },
];
