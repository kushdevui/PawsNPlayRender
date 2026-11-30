// Drop-off checklist (/checklist), step 3 of the pre-stay flow. Nothing is submitted: ticks live on the device only.
// DRAFT: every item restates a rule from the Boarding Consent & Waiver (source noted per item) - replace with the
// final checklist wording when it is ready.

export interface ChecklistItem {
  id: string;
  text: string;
  /** Short explanation under the item (optional). */
  hint?: string;
}

export interface ChecklistSection {
  id: string;
  title: string;
  items: ChecklistItem[];
}

export const checklistText = {
  pageTitle: "Drop-off checklist | Paws N' Play",
  heading: 'Drop-off checklist',
  intro: 'Run through this on the day, so nothing gets left behind. Nothing to submit - tick things off as you go.',
  allDone: 'All done. See you at drop-off!',
  reset: 'Clear ticks',
};

export const checklistSections: ChecklistSection[] = [
  {
    id: 'before',
    title: 'Before you leave home',
    items: [
      // Waiver, Part A: Ticks and fleas
      { id: 'ticks', text: 'Your dog is free of ticks and fleas', hint: 'Give them a quick check. If you find any, please wait until they are clear.' },
      // Waiver, Part A: Recent illness
      { id: 'illness', text: 'No cough, vomiting, loose motions or skin infection in the past week', hint: 'If there was, tell us before you come.' },
      // Waiver, Part A: Heat
      { id: 'heat', text: 'Your dog is not in heat', hint: 'We do not take female dogs who are in heat.' },
      // Waiver, Part A: Vaccinations / Deworming
      { id: 'records', text: 'We have a copy of the vaccination and deworming record', hint: 'Dewormed within the last month, ideally at least a week before the stay.' },
      // Steps 1 and 2
      { id: 'forms', text: 'The consent form is signed and the Know Your Dog questionnaire is sent' },
    ],
  },
  {
    id: 'pack',
    title: 'What to pack',
    items: [
      // Waiver, Part A: Food
      { id: 'food', text: 'Food, kibble or treats, if your dog has a special diet', hint: 'Tell us how much to give and when.' },
      // Questionnaire: medication (name, dose and timing)
      { id: 'meds', text: 'Medication, with the name, dose and timing written down' },
      // Waiver, Part A: Water
      { id: 'bowls', text: 'Their own food or water bowls, if you asked for separate ones' },
      // Waiver, Part B: Belongings
      { id: 'labels', text: 'A label on everything you send', hint: 'Toys, beds, collars and bowls.' },
    ],
  },
  {
    id: 'dropoff',
    title: 'At drop-off',
    items: [
      // Waiver, Part B: Emergency contact
      { id: 'contact', text: 'Your emergency contact knows, and can be reached during the stay' },
      // Waiver, Part B: Pickup / Stays beyond your booking
      { id: 'pickup', text: 'You have confirmed the pickup date with us', hint: 'Time beyond your booking is charged as per our rate card.' },
      // Waiver, Part A: Check at drop-off
      { id: 'check', text: 'A few minutes for our arrival check', hint: 'We look over every dog for ticks, signs of illness and heat.' },
    ],
  },
];
