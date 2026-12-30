import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter/foundation.dart';

import '../config.dart';

/// Lets the admin page show which country each person is in. Website only:
/// the phone apps never call this.
///
/// The `recordCountry` Cloud Function works the country out from the
/// request's IP address, so the browser's location is never used. It keeps
/// only the first country it finds, and not the address.
class Country {
  static Future<void> record(String personId) async {
    if (!kIsWeb) return;
    try {
      await FirebaseFunctions.instanceFor(region: kFunctionsRegion)
          .httpsCallable('recordCountry')
          .call<Object?>({'chatId': kChatId, 'personId': personId});
    } catch (e) {
      // The chat works without it; the next visit tries again.
      debugPrint('Country not recorded: $e');
    }
  }
}
