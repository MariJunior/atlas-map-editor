import { search } from '../server/search.js'
export default {
  fetch(request: Request) {
    return search('geocode', request, process.env)
  },
}
