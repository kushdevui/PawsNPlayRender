// The three steps a dog parent completes before a stay, shown on /welcome and linked from each step's page.
// Step 1 = waiver, step 2 = Know Your Dog questionnaire, step 3 = drop-off checklist.
import type { Href } from 'expo-router';
import type { IconName } from '@/components/common/Icon';

export interface StepDef {
  n: 1 | 2 | 3;
  title: string;
  text: string;
  time: string;
  button: string;
  href: Href;
  icon: IconName;
}

export const welcomeText = {
  pageTitle: "Before your stay | Paws N' Play",
  heading: "Three quick steps before your dog's stay",
  subline:
    'Takes about ten minutes in all. It helps us get to know your dog before they arrive, so their stay is safe, comfortable and fun.',
  footer: "Stuck on anything? Message us on WhatsApp and we'll help.",
  /** Used in the link text when a WhatsApp number is configured. */
  footerLink: 'Message us on WhatsApp',
  allSteps: 'See all three steps',
  nextStep: 'Next step',
};

export const steps: StepDef[] = [
  {
    n: 1,
    title: 'Read and sign the consent form',
    text: 'How Paws N Play works, what to expect, and what we need you to confirm.',
    time: 'About 5 minutes',
    button: 'Read and sign',
    href: '/waiver',
    icon: 'file-sign',
  },
  {
    n: 2,
    title: 'Tell us about your dog',
    text: "Their health, food, habits and quirks, plus any extras you'd like for this stay.",
    time: 'About 5 minutes',
    button: 'Start questionnaire',
    href: '/know-your-dog',
    icon: 'dog',
  },
  {
    n: 3,
    title: 'Check the drop-off list',
    text: 'A short list to run through on the day, so nothing gets left behind. Tick it and send it to us.',
    time: 'About 2 minutes',
    button: 'Open checklist',
    href: '/checklist',
    icon: 'clipboard-check-outline',
  },
];

export const stepAfter = (n: StepDef['n']): StepDef | undefined => steps.find((s) => s.n === n + 1);

/**
 * Business WhatsApp number (digits, with country code, e.g. 919876543210). Set EXPO_PUBLIC_WHATSAPP_NUMBER at build
 * time to make "Message us on WhatsApp" a link; without it the line is shown as plain text.
 */
export const whatsAppNumber = (process.env.EXPO_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');
export const whatsAppLink = whatsAppNumber ? `https://wa.me/${whatsAppNumber}` : '';

/** From the waiver PDF's last page ("Ready for their close-up?"). */
export const instagram = {
  handle: '@pawsnplay_dogboarding',
  url: 'https://www.instagram.com/pawsnplay_dogboarding/',
  title: 'Ready for their close-up?',
  text: 'This might be your dog’s social media debut, or they might already be a pro. Either way, stay tuned for updates from their stay on our Instagram!',
  button: 'Follow @pawsnplay_dogboarding',
};
