"""What the contact form (contact.py) and the chat (ask_ai.py) both do with what visitors send."""

import ipaddress

from flask import request


def visitor():
    """Who's asking, for the rate limits: their IP address. With IPv6 one person gets a whole network (a /64)
    and can switch between billions of addresses, so all of it counts as one visitor."""
    ip = request.remote_addr or "unknown"
    try:
        address = ipaddress.ip_address(ip)
    except ValueError:
        return ip
    if address.version == 4:
        return ip
    if address.ipv4_mapped:                 # an IPv4 address written as IPv6
        return str(address.ipv4_mapped)
    return str(ipaddress.ip_network((int(address), 64), strict=False))


def clean_text(value):
    """As text, without broken characters (half an emoji, say), which can't be saved or sent."""
    return str(value).encode("utf-8", "ignore").decode("utf-8")
