export interface Track {
  id: string;
  title: string;
  artist: string;
  src: string;
}

export const SOUNDTRACK: Track[] = [
  {
    id: 'rotten-as-october',
    title: 'Rotten as October',
    artist: 'BIODECAY OST',
    src: '/audio/Rotten_as_October.mp3'
  },
  {
    id: 'the-abandoned-station',
    title: 'The Abandoned Station',
    artist: 'BIODECAY OST',
    src: '/audio/The_Abandoned_Station.mp3'
  },
  {
    id: 'no-shelter-in-the-tall-grass',
    title: 'No Shelter in the Tall Grass',
    artist: 'BIODECAY OST',
    src: '/audio/no_shelter_in_the_tall_grass.mp3'
  },
  {
    id: 'save-me-some',
    title: 'Save Me Some',
    artist: 'BIODECAY OST',
    src: '/audio/Save_Me_Some.mp3'
  },
  {
    id: 'letters-to-the-dam',
    title: 'Letters To The Dam',
    artist: 'BIODECAY OST',
    src: '/audio/Letters_To_The_Dam.mp3'
  }
];
