/** Every image in one place so `require` paths are static (Metro needs that). */
export const art = {
  bg: require('./assets/dig/cave-bg.jpg'),
  tunnel: require('./assets/dig/splash-tunnel.jpg'),
  mark: require('./assets/mark.png'),
  cart: require('./assets/dig/cart.png'),
  lantern: require('./assets/dig/lantern.png'),
  dynamite: require('./assets/dig/dynamite.png'),
  rail: require('./assets/dig/rail.png'),
  burst: require('./assets/dig/burst.png'),
  rock: require('./assets/dig/block-rock.png'),
  veins: require('./assets/dig/block-veins.png'),
  geode: require('./assets/dig/block-geode.png'),
  coins: require('./assets/dig/coins.png'),
  emerald: require('./assets/dig/emerald.png'),
  diamond: require('./assets/dig/diamond.png'),
  chest: require('./assets/dig/chest.png'),
  stadium: require('./assets/app/stadium.jpg'),
  ball: require('./assets/app/ball.jpg'),
  digCover: require('./assets/app/dig-cover.jpg'),
  liftoff: require('./assets/app/liftoff.jpg'),
  fights: require('./assets/app/fights.jpg'),
  races: require('./assets/app/races.jpg'),
} as const

export type CharacterId = 'girl' | 'prospector' | 'mole' | 'robot'

export const characters: Record<
  CharacterId,
  { name: string; blurb: string; body: number; face: number; aspect: number }
> = {
  girl: {
    name: 'Rox',
    blurb: 'The miner girl',
    body: require('./assets/chars/girl.png'),
    face: require('./assets/chars/girl_face.png'),
    aspect: 0.556,
  },
  prospector: {
    name: 'Gus',
    blurb: 'The old prospector',
    body: require('./assets/chars/prospector.png'),
    face: require('./assets/chars/prospector_face.png'),
    aspect: 0.592,
  },
  mole: {
    name: 'Digby',
    blurb: 'The mole',
    body: require('./assets/chars/mole.png'),
    face: require('./assets/chars/mole_face.png'),
    aspect: 0.653,
  },
  robot: {
    name: 'Bolt',
    blurb: 'The dented robot',
    body: require('./assets/chars/robot.png'),
    face: require('./assets/chars/robot_face.png'),
    aspect: 0.663,
  },
}
