// Reuse the npm server's exact request handler without opening a listening port.
import { catalogHttp } from './node_modules/style-dictionary-dlite-tokens/lib/mcp/http.js';

const server = catalogHttp('0.0.0.0', ['https://claude.ai', 'https://chatgpt.com', 'https://hopetambala.github.io']);
export default function request(req, res) {
  server.emit('request', req, res);
}
