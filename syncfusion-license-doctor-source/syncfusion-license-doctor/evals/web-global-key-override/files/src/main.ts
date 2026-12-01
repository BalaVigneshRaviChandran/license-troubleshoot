import { registerLicense } from '@syncfusion/ej2-base';
import { environment } from './environments/environment';
registerLicense(environment.syncfusionLicense);
bootstrapApplication(AppComponent);
