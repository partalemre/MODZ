import { fallsWhole } from './foot-fall'
import { test } from './fixtures'

test('fall: whichever Client falls on Windows, the scene stays whole with none in it, and they come back after the wait', () => fallsWhole('windows', 2))
