/**
 * Supabase Edge Function: Books Search
 *
 * Provides a secure proxy to the Google Books API for book metadata searches.
 * Keeps GOOGLE_BOOKS_API_KEY server-side so it is never bundled into client JS.
 *
 * @request_body { "query": string } - The search query for the book.
 * @env_vars GOOGLE_BOOKS_API_KEY - Optional/recommended Google Books API key secret.
 * @returns {GoogleBooksResponse} - Search results from Google Books API.
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { query } = await req.json();
    if (typeof query !== 'string' || !query.trim()) {
      throw new Error('Missing or empty search query.');
    }

    let url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
      query.trim(),
    )}&maxResults=5`;

    const apiKey = Deno.env.get('GOOGLE_BOOKS_API_KEY');
    if (apiKey) {
      url += `&key=${encodeURIComponent(apiKey)}`;
    } else {
      console.warn(
        'GOOGLE_BOOKS_API_KEY secret not set; falling back to unauthenticated quota.',
      );
    }

    const response = await fetch(url);
    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `Google Books API responded with ${response.status}: ${errorText}`,
      );
      throw new Error(`Google Books API error: ${response.status}`);
    }

    const data = await response.json();
    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Function Error: ${message}`);

    return new Response(JSON.stringify({ error: message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
