// Fælles tilstand for fanerne, så forældre-fanen bruger tallene fra beregneren.
import { indlaes, type Scenarie } from './tilstand'

export const scenarie: Scenarie = $state(indlaes())
