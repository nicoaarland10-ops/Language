#!/usr/bin/env python3
"""
Example integration of Scrapegraph-ai with the Italian Language Learning App.

This script demonstrates how to use Scrapegraph-ai to scrape Italian phrases
from websites and integrate them into the learning app.

Usage:
    python3 scrapegraph_example.py
"""

import json
from scrapegraph_py import Client

# Initialize the Scrapegraph-ai client
client = Client()

def scrape_italian_phrases(url: str, prompt: str) -> dict:
    """
    Scrape Italian phrases from a given URL using Scrapegraph-ai.

    Args:
        url: The website URL to scrape
        prompt: The instruction prompt for what to extract

    Returns:
        A dictionary containing the scraped data
    """
    try:
        result = client.scrape(url, prompt)
        return result
    except Exception as e:
        print(f"Error scraping {url}: {e}")
        return {}


def example_usage():
    """
    Example showing how to scrape Italian restaurant phrases.
    """
    print("Scrapegraph-ai Integration Example")
    print("=" * 50)
    print("\nTo use this library, you need:")
    print("1. An API key from scrapegraph.com")
    print("2. Set it as environment variable: SCRAPEGRAPH_API_KEY")
    print("\nExample code (once API key is set):")
    print("""
    from scrapegraph_py import Client

    client = Client()

    # Scrape Italian restaurant phrases
    result = client.scrape(
        "https://example.com/italian-restaurant-phrases",
        "Extract all Italian restaurant phrases with English translations"
    )

    # Extract the data
    if result and 'result' in result:
        phrases = result['result']
        print(json.dumps(phrases, indent=2))
    """)
    print("\n" + "=" * 50)
    print("The scraped data can then be integrated into js/data.js")
    print("as new phrasebook entries.")


if __name__ == "__main__":
    example_usage()
