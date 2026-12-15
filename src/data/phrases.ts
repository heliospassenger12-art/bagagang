/**
 * Phrases utiles à l'arrivée, en français et dans six langues. Embarquées dans l'app : elles marchent
 * SANS réseau. Phrases courtes et polies (vouvoiement), à montrer à quelqu'un ou à lire.
 * Portugais : celui du Portugal (« comboio », « autocarro »), compris aussi au Brésil.
 */
import type { PhraseLanguage } from '@/domain/arrival';

export interface Phrase {
  id: string;
  fr: string;
  translations: Record<PhraseLanguage, string>;
}

export const ARRIVAL_PHRASES: readonly Phrase[] = [
  {
    id: 'hello',
    fr: 'Bonjour',
    translations: { en: 'Hello', es: 'Hola, buenos días', it: 'Buongiorno', pt: 'Olá, bom dia', de: 'Guten Tag', nl: 'Goedendag' },
  },
  {
    id: 'thanks',
    fr: 'Merci beaucoup',
    translations: {
      en: 'Thank you very much',
      es: 'Muchas gracias',
      it: 'Grazie mille',
      pt: 'Muito obrigado',
      de: 'Vielen Dank',
      nl: 'Hartelijk bedankt',
    },
  },
  {
    id: 'speak',
    fr: 'Parlez-vous français ou anglais ?',
    translations: {
      en: 'Do you speak French?',
      es: '¿Habla usted francés o inglés?',
      it: 'Parla francese o inglese?',
      pt: 'Fala francês ou inglês?',
      de: 'Sprechen Sie Französisch oder Englisch?',
      nl: 'Spreekt u Frans of Engels?',
    },
  },
  {
    id: 'taxi',
    fr: 'Où sont les taxis ?',
    translations: {
      en: 'Where are the taxis?',
      es: '¿Dónde están los taxis?',
      it: 'Dove sono i taxi?',
      pt: 'Onde estão os táxis?',
      de: 'Wo sind die Taxis?',
      nl: 'Waar zijn de taxi’s?',
    },
  },
  {
    id: 'train',
    fr: 'Où est le train pour le centre-ville ?',
    translations: {
      en: 'Where is the train to the city centre?',
      es: '¿Dónde está el tren al centro de la ciudad?',
      it: 'Dov’è il treno per il centro città?',
      pt: 'Onde fica o comboio para o centro da cidade?',
      de: 'Wo fährt der Zug ins Stadtzentrum?',
      nl: 'Waar is de trein naar het centrum?',
    },
  },
  {
    id: 'bus',
    fr: 'Où est l’arrêt de bus ?',
    translations: {
      en: 'Where is the bus stop?',
      es: '¿Dónde está la parada de autobús?',
      it: 'Dov’è la fermata dell’autobus?',
      pt: 'Onde fica a paragem de autocarro?',
      de: 'Wo ist die Bushaltestelle?',
      nl: 'Waar is de bushalte?',
    },
  },
  {
    id: 'address',
    fr: 'À cette adresse, s’il vous plaît.',
    translations: {
      en: 'To this address, please.',
      es: 'A esta dirección, por favor.',
      it: 'A questo indirizzo, per favore.',
      pt: 'Para esta morada, por favor.',
      de: 'Zu dieser Adresse, bitte.',
      nl: 'Naar dit adres, alstublieft.',
    },
  },
  {
    id: 'price',
    fr: 'Combien ça coûte ?',
    translations: {
      en: 'How much is it?',
      es: '¿Cuánto cuesta?',
      it: 'Quanto costa?',
      pt: 'Quanto custa?',
      de: 'Wie viel kostet das?',
      nl: 'Hoeveel kost het?',
    },
  },
  {
    id: 'card',
    fr: 'Puis-je payer par carte ?',
    translations: {
      en: 'Can I pay by card?',
      es: '¿Puedo pagar con tarjeta?',
      it: 'Posso pagare con la carta?',
      pt: 'Posso pagar com cartão?',
      de: 'Kann ich mit Karte bezahlen?',
      nl: 'Kan ik met de kaart betalen?',
    },
  },
  {
    id: 'write',
    fr: 'Pouvez-vous l’écrire, s’il vous plaît ?',
    translations: {
      en: 'Could you write it down, please?',
      es: '¿Puede escribirlo, por favor?',
      it: 'Può scriverlo, per favore?',
      pt: 'Pode escrever, por favor?',
      de: 'Können Sie es bitte aufschreiben?',
      nl: 'Kunt u het opschrijven, alstublieft?',
    },
  },
  {
    id: 'lost',
    fr: 'Je suis perdu. Pouvez-vous m’aider ?',
    translations: {
      en: 'I’m lost. Can you help me?',
      es: 'Estoy perdido. ¿Puede ayudarme?',
      it: 'Mi sono perso. Può aiutarmi?',
      pt: 'Estou perdido. Pode ajudar-me?',
      de: 'Ich habe mich verlaufen. Können Sie mir helfen?',
      nl: 'Ik ben verdwaald. Kunt u mij helpen?',
    },
  },
  {
    id: 'toilets',
    fr: 'Où sont les toilettes ?',
    translations: {
      en: 'Where are the toilets?',
      es: '¿Dónde están los baños?',
      it: 'Dove sono i bagni?',
      pt: 'Onde fica a casa de banho?',
      de: 'Wo sind die Toiletten?',
      nl: 'Waar zijn de toiletten?',
    },
  },
];
