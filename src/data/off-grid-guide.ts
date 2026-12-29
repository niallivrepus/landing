/** Shared by the off-grid page and the initial HTML response. */
export const guide = [
  {
    title: "How do I text without cell service or Wi-Fi?",
    body: "Set up Jokuh on both phones while online. Allow nearby connections, leave Bluetooth on and open Jokuh on both devices. Find the other person in People nearby and send a short test message. Check the other screen for a reply before you split up.",
  },
  {
    title: "What does sovereign communication mean?",
    body: "Imagine the cell network goes down at a festival. You and a friend can still exchange a message directly between nearby phones. That’s the part of communication you control here. No internet, no towers, no server for that local exchange. Reaching someone across the country still requires a route to them.",
  },
  {
    title: "Can I message someone using Bitchat?",
    body: "For nearby text, Jokuh can exchange plain messages with compatible Bitchat users over Bluetooth. Keep both apps open and test a reply. This connection doesn’t carry voice calls.",
    link: "https://github.com/permissionlesstech/bitchat", label: "How Bitchat works",
  },
  {
    title: "When would I need a Meshtastic radio?",
    body: "Nearby Jokuh phones can talk directly. If your group needs to send short messages beyond phone range, Meshtastic uses separate LoRa radios to relay them. Phones alone don’t transmit LoRa. Test the actual route with compatible hardware before relying on it.",
    link: "https://meshtastic.org/", label: "Explore Meshtastic",
  },
  {
    title: "How far can off-grid communications reach?",
    body: "A clear path across a field and a crowded venue can give very different results. Walls, terrain, radio settings and gaps between devices affect delivery. Try both directions at the places you plan to use. A queued message may still be on your phone.",
    link: "/events", label: "Plan a test at an event",
  },
];
