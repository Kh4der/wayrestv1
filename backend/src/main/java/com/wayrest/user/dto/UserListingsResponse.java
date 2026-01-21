package com.wayrest.user.dto;

import com.wayrest.charger.dto.ChargerListResponse;
import com.wayrest.space.dto.SpaceListResponse;
import java.util.List;

public record UserListingsResponse(
    List<ChargerListResponse> chargers,
    List<SpaceListResponse> spaces,
    int totalChargers,
    int totalSpaces
) {}
