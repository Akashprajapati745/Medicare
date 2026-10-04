const https = require("https");


// =====================================
// FIND NEARBY PHARMACIES
// =====================================

module.exports.nearby = (req, res) => {

    const { lat, lng, medicine } = req.query;


    // =====================================
    // CHECK LOCATION
    // =====================================

    if (!lat || !lng) {

        return res.status(400).json({

            error:
                "Latitude and longitude are required"

        });

    }


    // =====================================
    // OVERPASS QUERY
    // =====================================

    const query = `
        [out:json][timeout:25];

        nwr(
            around:5000,
            ${lat},
            ${lng}
        )["amenity"="pharmacy"];

        out center;
    `;


    const postData =
        "data=" +
        encodeURIComponent(query);


    // =====================================
    // REQUEST OPTIONS
    // =====================================

    const options = {

        hostname:
            "overpass-api.de",

        path:
            "/api/interpreter",

        method:
            "POST",

        headers: {

            "Content-Type":
                "application/x-www-form-urlencoded",

            "Content-Length":
                Buffer.byteLength(postData),

            "User-Agent":
                "MEDICARE-College-Project/1.0"

        }

    };


    // =====================================
    // REQUEST
    // =====================================

    const request =
        https.request(
            options,
            (apiRes) => {

                let data = "";


                apiRes.on(
                    "data",
                    (chunk) => {

                        data += chunk;

                    }
                );


                apiRes.on(
                    "end",
                    () => {

                        console.log(
                            "Overpass status:",
                            apiRes.statusCode
                        );


                        // =================================
                        // API ERROR
                        // =================================

                        if (
                            apiRes.statusCode !== 200
                        ) {

                            console.log(
                                "Overpass response:",
                                data.slice(0, 500)
                            );


                            return res
                                .status(502)
                                .json({

                                    error:
                                        "Location service is temporarily unavailable"

                                });

                        }


                        // =================================
                        // PARSE RESPONSE
                        // =================================

                        try {

                            const result =
                                JSON.parse(data);


                            // =================================
                            // FORMAT PHARMACIES
                            // =================================

                            const pharmacies =
                                result.elements.map(
                                    (place) => {

                                        const tags =
                                            place.tags || {};


                                        return {

                                            id:
                                                place.id,


                                            name:
                                                tags.name ||
                                                "Unnamed Pharmacy",


                                            address:
                                                tags["addr:street"] ||
                                                "Address not available",


                                            city:
                                                tags["addr:city"] ||
                                                "",


                                            phone:
                                                tags.phone ||
                                                tags["contact:phone"] ||
                                                null,


                                            latitude:
                                                place.lat ??
                                                place.center?.lat,


                                            longitude:
                                                place.lon ??
                                                place.center?.lon

                                        };

                                    }
                                );


                            // =================================
                            // RESPONSE
                            // =================================

                            res.json({

                                medicine:
                                    medicine || null,

                                count:
                                    pharmacies.length,

                                availabilityVerified:
                                    false,

                                pharmacies

                            });

                        }


                        catch (error) {

                            console.error(
                                "JSON parse error:",
                                error.message
                            );


                            res.status(500).json({

                                error:
                                    "Invalid response from location service"

                            });

                        }

                    }
                );

            }
        );


    // =====================================
    // REQUEST ERROR
    // =====================================

    request.on(
        "error",
        (error) => {

            console.error(
                "Overpass request error:",
                error.message
            );


            res.status(500).json({

                error:
                    "Failed to contact location service"

            });

        }
    );


    // =====================================
    // SEND REQUEST
    // =====================================

    request.write(postData);

    request.end();

};