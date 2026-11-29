// Load .env so integration tests can reach the configured database.
import 'dotenv/config'

process.env.NEWSLETTER_TOKEN_SECRET ||= 'test-secret'
