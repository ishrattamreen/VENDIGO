def get_vendor(client, user_id: str):
    response = (
        client.table("vendors")
        .select("*")
        .eq("auth_user_id", user_id)
        .limit(1)
        .execute()
    )
    return response.data[0] if response.data else None


def register_vendor(client, user):
    existing = get_vendor(client, str(user.id))

    if existing:
        raise ValueError("Vendor profile already exists")

    return {
        "auth_user_id": str(user.id),
        "phone_number": user.phone,
        "profile_status": "pending",
        "identity_verification_status": "not_verified",
        "licence_status": "not_provided",
        "is_demo": False,
    }


def create_vendor(client, user, request):
    payload = register_vendor(client, user)
    payload["display_name"] = request.display_name
    payload["vendor_category"] = request.vendor_category

    if request.locality_id is not None:
        payload["locality_id"] = str(request.locality_id)

    response = client.table("vendors").insert(payload).select("*").execute()

    if not response.data:
        raise RuntimeError("Vendor profile creation failed")

    return response.data[0]


def update_vendor(client, user_id: str, updates: dict):
    if not updates:
        raise ValueError("No fields provided for update")

    response = (
        client.table("vendors")
        .update(updates)
        .eq("auth_user_id", user_id)
        .select("*")
        .execute()
    )

    if not response.data:
        raise LookupError("Vendor profile not found")

    return response.data[0]