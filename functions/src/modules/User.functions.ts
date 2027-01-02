/*
 * sri sri guru gauranga jayatah
 */
import { getAuth } from 'firebase-admin/auth';
import { ServerValue, getDatabase } from 'firebase-admin/database';
import * as functions from 'firebase-functions/v1';
import { DateTimeConverter } from '../DateTimeConverter';
import { Spreadsheet } from '../Spreadsheet';
import { authorize } from '../auth';
import { registrationsSpreadsheetId } from '../params';

enum RegistrationColumns {
  Details = 'Details',
  Status = 'Status',
  Timestamp = 'Timestamp',
  Name = 'Name',
  Country = 'Country',
  EmailAddress = 'Email Address',
  PhoneNumber = 'Phone Number',
  WhatsApp = 'WhatsApp',
  Languages = 'Languages',
  Services = 'Services',
  Experience = 'Experience',
  Influencer = 'Influencer',
  RecommendedBy = 'Recommended By',
}

enum Roles {
  CR = 'CR',
  FC = 'FC',
  TE = 'TE',
  SE = 'SE',
  SQR = 'SQR',
}

enum Decision {
  Yes = 'Yes',
  No = 'No',
}

/**
 * 1. Scan the Registrations Google Sheet and exports any new users to database
 * 2. Do not import if user email already exists
 *
 */
export const importUserRegistrationData = functions.https.onCall(
  async (data, context) => {
    authorize(context, ['coordinator']);

    const sheet = await Spreadsheet.open(
      registrationsSpreadsheetId.value(),
      'Registrations'
    );

    const registrationRows = await sheet.getRows();

    const readyForDatabaseUpdate = registrationRows.map((row) => {
      return {
        notes: row[RegistrationColumns.Details],
        status: row[RegistrationColumns.Status],
        timestamp: DateTimeConverter.fromSerialDate(
          row[RegistrationColumns.Timestamp] as number,
          sheet.timeZone
        ).toMillis(),
        name: row[RegistrationColumns.Name],
        location: row[RegistrationColumns.Country],
        emailAddress: row[RegistrationColumns.EmailAddress] as string,
        phoneNumber: row[RegistrationColumns.PhoneNumber],
        isAvailableOnWhatsApp: row[RegistrationColumns.WhatsApp],
        languages: (row[RegistrationColumns.Languages] as string)
          .split(',')
          .reduce((result, language: string) => {
            result[language.trim()] = true;
            return result;
          }, {}),
        services: row[RegistrationColumns.Services],
        roles: {
          CR: row[Roles.CR] === Decision.Yes,
          FC: row[Roles.FC] === Decision.Yes,
          TE: row[Roles.TE] === Decision.Yes,
          SE: row[Roles.SE] === Decision.Yes,
          SQR: row[Roles.SQR] === Decision.Yes,
        },
        experience: row[RegistrationColumns.Experience],
        influencer: row[RegistrationColumns.Influencer],
        recommendedBy: row[RegistrationColumns.RecommendedBy],
      };
    });

    await Promise.all(
      readyForDatabaseUpdate.map(async (spreadsheetRecord) => {
        const usersRef = getDatabase().ref('/users');
        const snapshot = await usersRef
          .orderByChild('emailAddress')
          .equalTo(spreadsheetRecord['emailAddress'])
          .once('value');
        if (snapshot.exists() === false) {
          // No such email exist, create new record
          await usersRef.push(spreadsheetRecord);
        }
      })
    );
  }
);

/**
 * Process registration of webform data
 * 1. Registers user by transferring data into /users/ path
 * 2. Check if users already exists
 *
 * @function restructureRegistrationData()
 */
export const restructureRegistrationData = functions.database
  .ref('/webforms/registration/{registration_id}')
  .onCreate(async (snapshot) => {
    const webform = snapshot.val();

    const oldUser = await getDatabase()
      .ref('/users/')
      .orderByChild('/emailAddress')
      .equalTo(webform.email_address as string)
      .once('value');

    // If the user already exists stop the execution and log the error
    if (oldUser.val() !== undefined) {
      console.warn(
        `Warning! User already exist with email: ${webform.email_address}`
      );
      return false;
    }

    const serviceRoles = {
      'Content Reporting': 'CR',
      'Track Editing': 'TE',
      'Sound Engineering': 'SE',
      'Fidelity Checking': 'FC',
    };

    // if user email doesn't exists prepare the newUser Object
    const newUser = {
      timestamp: webform.completed,
      emailAddress: webform.email_address,
      phoneNumber: webform.contact_number,
      isAvailableOnWhatsApp: webform.i_am_available_on_whatsapp === 1,
      languages: (webform.languages as string[]).reduce((result, language) => {
        result[language] = true;
        return result;
      }, {}),
      location: webform.country,
      name: webform.your_name,
      services: Object.values(webform.seva as Record<string, string>).join(
        ', '
      ),
      experience: webform.experience,
      influencer: webform.where_did_u_hear_about_this_seva,
      recommendedBy: webform.recommended_by,
      roles: (webform.seva as string[]).reduce((result, service) => {
        const code = serviceRoles[service];
        result[code] = true;

        return result;
      }, {}),
    };

    await getDatabase().ref(`/users/`).push(newUser);

    return true;
  });

export const updateUserClaims = functions.database
  .ref('/users/{uid}/roles')
  .onWrite(async (change, { params: { uid } }) => {
    const user = await getAuth().getUser(uid);

    if (!user) {
      console.warn(`User ${uid} does not exist.`);
      return;
    }

    console.info(`Setting claims for ${user.email}:`, change.after.val());
    await getAuth().setCustomUserClaims(user.uid, {
      roles: change.after.val(),
    });

    /// Triggering refresh on the client.
    await change.after.ref.parent
      .child('refreshTime')
      .set(ServerValue.TIMESTAMP);
  });

export const addNewUserToDatabase = functions.auth
  .user()
  .onCreate(async (event) => {
    console.info(`User ${event.displayName} (${event.email}) is created.`);
    await getDatabase().ref(`/users`).child(event.uid).set({
      emailAddress: event.email,
    });
  });

export const getAssignees = functions.https.onCall(
  async ({ phase, skills }: { phase: string; skills: string[] }, context) => {
    authorize(context, ['SQR.coordinator', 'TE.coordinator', 'TR.coordinator']);

    // Backward compatibility, some clients pass the `phase` parameter.
    skills ||= [phase || Roles.CR];

    const registrationsSheet = await Spreadsheet.open(
      registrationsSpreadsheetId.value(),
      'Registrations'
    );

    const rows = await registrationsSheet.getRows();

    return rows
      .filter((item) => skills.some((skill) => item[skill] === Decision.Yes))
      .map((item) => ({
        emailAddress: (item['Email Address'] as string)?.trim(),
        name: item['Name'],
        location: item['Country'],
        languages: item['Languages']
          ? (item['Languages'] as string).split(/,\s?/)
          : [],
        phone: item['Phone Number'],
        id: (item['Email Address'] as string)?.trim(),
        skills: skills.filter((skill) => item[skill] === Decision.Yes),
      }));
  }
);
