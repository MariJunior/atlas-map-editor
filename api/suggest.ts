import { search } from '../server/search.js'
export default {
  fetch(request: Request) {
    return search('suggest', request, process.env)
  },
}
