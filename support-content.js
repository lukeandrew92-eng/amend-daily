export const SUPPORT_CONTENT = {
  title: 'Need Immediate Support?',
  intro: 'This prototype does not provide crisis or emergency support. Before public release, Amend Movement must replace the placeholders below with verified Australian services and have the content reviewed by an appropriately qualified person.',
  emergency: {
    label: 'Immediate danger or emergency',
    instruction: 'Call the verified Australian emergency number added by Amend Movement before release.',
    status: 'PLACEHOLDER - MUST BE VERIFIED'
  },
  services: [
    { name: 'Australian crisis support service', contact: 'VERIFIED CONTACT REQUIRED', availability: 'Confirm operating hours before release.' },
    { name: 'Men’s mental-health support service', contact: 'VERIFIED CONTACT REQUIRED', availability: 'Confirm operating hours before release.' },
    { name: 'Local health or emergency service', contact: 'VERIFIED CONTACT REQUIRED', availability: 'Confirm location and availability before release.' }
  ]
};

export const CALM_PROMPTS = [
  { id: 'calm_identity', label: 'How I thrive', prompt: 'What would grounded leadership look like in one part of my life today?' },
  { id: 'calm_relationships', label: 'Healthy relationships', prompt: 'What would safe, clear connection look like in one real conversation?' },
  { id: 'calm_boundaries', label: 'Needs and boundaries', prompt: 'What do I need, and what respectful boundary or request supports it?' },
  { id: 'calm_little_me', label: 'How I hold little me', prompt: 'What does the younger part of me need to hear from the man I am today?' }
];
