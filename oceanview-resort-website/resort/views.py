from django.shortcuts import render

from .room_data import CONTACT, SUITES

RATE_LABELS = {
    "government": "Government & Military Rate",
    "use_points": "Use Points",
    "travel_agents": "Travel Agents",
    "senior": "Senior Rate",
    "aaa": "AAA Rate",
}


def home(request):
    return render(request, "home.html")


def welcome(request):
    return render(request, "welcome.html")


def amenities(request):
    return render(request, "amenities.html")


def special_rates(request):
    context = {"submitted": False}

    if request.method == "POST":
        requested = [
            RATE_LABELS[key]
            for key in request.POST.getlist("selected-rates")
            if key in RATE_LABELS
        ]
        if request.POST.get("corporate_code", "").strip():
            requested.append("Corporate code")
        if request.POST.get("promotion_code", "").strip():
            requested.append("Promotion code")

        context = {"submitted": True, "requested": requested}

    return render(request, "special_rates.html", context)

def location(request):
    return render(request, "location.html")


def rooms(request):
    # Suite content comes from resort/room_data.py.
    # Dynamic pricing hook: replace suite["price"] here with the computed
    # rate (base rate + seasonal rules) before passing the list to the template.
    return render(request, "rooms.html", {"suites": SUITES, "contact": CONTACT})
