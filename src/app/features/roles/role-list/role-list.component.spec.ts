import { portalSmokeProviders } from '../../../../testing/portal-smoke-providers';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { RoleList } from './role-list.component';
import Swal from 'sweetalert2';

describe('RoleList', () => {
  let fixture: ComponentFixture<RoleList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: portalSmokeProviders,
      imports: [RoleList]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoleList);
    fixture.detectChanges();
  });

  it('renders directory data without requesting time logs', () => {
    const http = TestBed.inject(HttpTestingController);
    const directory = http.expectOne(request => request.url === '/api/staff' && request.params.get('page') === '1');
    directory.flush({
      data: [{ id: 'staff-1', kind: 'Staff', name: 'Directory Staff', phone: '', role: 'Staff', isActive: true, isOnDuty: false }],
      total: 1, page: 1, pageSize: 8, summary: { total: 1, staff: 1, riders: 0 },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Directory Staff');
    http.expectNone(request => request.url === '/api/staff/time-logs');
    http.verify();
  });
  it('lets an admin create a Rider without a staff duty update', () => {
    const http=TestBed.inject(HttpTestingController);
    const empty={data:[],total:0,page:1,pageSize:8,summary:{total:0,staff:0,riders:0}};
    http.expectOne(request=>request.url==='/api/staff').flush(empty);
    spyOnProperty(fixture.componentInstance,'isAdmin','get').and.returnValue(true);
    spyOn(Swal,'fire').and.returnValue(Promise.resolve({isConfirmed:true,isDenied:false,isDismissed:false}));
    fixture.componentInstance.formStaff={name:'New Rider',email:'rider@example.test',phone:'03001234567',role:'Rider',shift:'General Full Day',status:'Off Duty',cnic:''};
    fixture.componentInstance.password='Temporary123!';
    fixture.componentInstance.saveStaff();
    const create=http.expectOne(request=>request.url==='/api/staff'&&request.method==='POST');
    expect(create.request.body.role).toBe('Rider');
    create.flush({id:'rider-1',userId:'user-1'});
    http.expectNone(request=>request.url.includes('/duty'));
    http.expectOne(request=>request.url==='/api/staff'&&request.method==='GET').flush(empty);
    expect(fixture.componentInstance.busy).toBeFalse();http.verify();
  });
});
