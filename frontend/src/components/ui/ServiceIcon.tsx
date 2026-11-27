import { Briefcase, CarFront, Compass, Plane, Route, Users, type LucideProps } from 'lucide-react'
import type { ServiceIcon as IconKey } from '../../content/services'

const map = { plane: Plane, car: CarFront, route: Route, users: Users, compass: Compass, briefcase: Briefcase }

export function ServiceIcon({ name, ...props }: { name: IconKey } & LucideProps) {
  const Icon = map[name]
  return <Icon aria-hidden="true" {...props} />
}
