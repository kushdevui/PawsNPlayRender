// Drop-off checklist (/checklist), step 3 of the pre-stay flow. The dog parent ticks it and sends it (POST /checklists).
// Word for word from "Paws N Play: Drop-off Checklist" (final PDF, Dec 2026).

export interface ChecklistItem {
  id: string;
  text: string;
  /** Short explanation under the item (optional). */
  hint?: string;
}

export interface ChecklistSection {
  id: string;
  title: string;
  /** Italic line under the section title (optional). */
  note?: string;
  items: ChecklistItem[];
}

export const checklistText = {
  pageTitle: "Drop-off checklist | Paws N' Play",
  heading: 'Drop-off Checklist',
  intro:
    'A quick list to run through on drop-off day. Tick what applies and send it to us, so that you and we are both sure nothing was missed.',
  allDone: 'Everything is ticked. Send it to us below.',
  reset: 'Clear ticks',
  // Who is sending it (required).
  aboutTitle: 'About you',
  parentName: 'Your name',
  dogName: "Your dog's name",
  phone: 'Phone number',
  phoneHint: 'The number we can reach you on during the stay.',
  nameError: 'Please enter your name.',
  dogError: "Please enter your dog's name.",
  phoneError: 'Please enter a valid phone number.',
  noneTicked: 'Please tick at least one item before sending.',
  fixAbove: 'Please check the highlighted answers above.',
  unticked: (n: number) => `${n} ${n === 1 ? 'item is' : 'items are'} not ticked. You can still send it, and we will check at drop-off.`,
  submit: "Send to Paws N' Play",
  sending: 'Sending…',
  doneTitle: 'Thank you!',
  doneText: (dog: string) =>
    `We have your drop-off checklist${dog ? ` for ${dog}` : ''}. We will go through it with you at drop-off. See you soon!`,
  another: 'Send another checklist',
};

export const checklistSections: ChecklistSection[] = [
  {
    id: 'paperwork',
    title: 'Paperwork',
    items: [
      { id: 'waiver', text: 'Boarding Consent & Waiver signed' },
      { id: 'questionnaire', text: 'Know Your Dog questionnaire filled' },
      { id: 'vaccination', text: 'Vaccination record sent (anti-rabies and combined vaccine, both up to date)' },
      { id: 'deworming', text: 'Deworming done within the last three months, and the record or date sent' },
      { id: 'emergency', text: 'Emergency contact shared, and they know they are your contact' },
    ],
  },
  {
    id: 'today',
    title: 'Your dog today',
    items: [
      { id: 'trial', text: 'Trial visit done, if this is your dog’s first overnight stay' },
      { id: 'ticks', text: 'No ticks or fleas (we also check on arrival)' },
      { id: 'heat', text: 'Not in heat' },
      { id: 'illness', text: 'No cough, vomiting, loose motions or skin infection in the past week' },
      { id: 'sterilised', text: 'We know whether your dog is sterilised' },
      { id: 'changes', text: 'You have told us about anything that has changed since you filled the questionnaire' },
    ],
  },
  {
    id: 'sending',
    title: 'What you are sending with your dog',
    note: 'Tick only what applies, and please label everything.',
    items: [
      { id: 'food', text: 'Special food or kibble, with how much to give and when' },
      { id: 'treats', text: 'Your dog’s own treats' },
      { id: 'meds', text: 'Medication, with the name, dose and timing written down' },
      { id: 'bowls', text: 'Separate water or food bowls, if you asked for them' },
      { id: 'bed', text: 'Bed, blanket or a favourite toy' },
      { id: 'leash', text: 'Collar and leash' },
    ],
  },
  {
    id: 'confirm',
    title: 'Confirm with us at drop-off',
    items: [
      { id: 'extraMeal', text: 'Extra meal, if your dog needs one (extra at ₹150 per meal)' },
      { id: 'bath', text: 'Bath and dry, if you want one (extra at ₹750)' },
      { id: 'separate', text: 'Whether your dog is to be kept separately from other dogs' },
      {
        id: 'pickup',
        text: 'Pickup date and time (drop-off and pickup are between 10 am and 6 pm; extra time is charged at ₹500 for up to 4 hours or ₹950 for up to 9 hours)',
      },
      { id: 'updates', text: 'The number we should send video updates to' },
      { id: 'photos', text: 'Whether you’re happy for us to share photos and videos of your dog on Instagram and WhatsApp' },
    ],
  },
];
